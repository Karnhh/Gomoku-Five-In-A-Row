"""Builds the fonts of the oracle bone script, each in two weights, from the strokes in signs.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py

Unicode has no places for the script. The texts have the characters of today that the signs became, so
they can be read wherever these fonts are missing.
"""
import sys
from pathlib import Path

from signs import LATE, SIGNS

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import HEIGHT, Font, build_all, edges, enlarged, glyph  # noqa: E402
from strokes import outlines  # noqa: E402

# How tall a sign is and where it starts, in a thousandth of the font size; the room on either side of it;
# and how much larger the page shows the font (size-adjust in oracle-bone.css). The late scribes wrote small
# and close.
STYLES = {
    'Oracle Bone Early': (SIGNS, 880, -90, 62, 1.28),
    'Oracle Bone Late': ({**SIGNS, **LATE}, 800, -50, 74, 1.22),
}
PEN = {400: 27, 700: 41}  # half its width in each weight
LEAST = 420  # the width of the narrowest sign, or 一 and 十 would touch their neighbors


def draw(strokes, half, height, foot, side):
    """The glyph of a sign, in the middle of its room, and its width."""
    scale = (height - 2 * half) / 10
    left, right = edges(strokes)
    width = max(LEAST, (right - left) * scale + 2 * half + 2 * side)
    place = [(width - (right - left) * scale) / 2 - left * scale, foot + half]
    return glyph(line + place for line in outlines(strokes, half, scale)), round(width)


def build(family, weight, half):
    """One weight of one of the fonts."""
    signs, height, foot, side, larger = STYLES[family]
    font = Font(family, weight, 'after the shapes of the inscriptions', enlarged(larger), sCapHeight=HEIGHT)
    font.blank('space', 360, 0x20, 0xA0)
    for sign, strokes in signs.items():
        font.add(f'uni{ord(sign):04X}', *draw(strokes, half, height, foot, side), ord(sign))
    font.save(Path(__file__).parent.parent)


if __name__ == '__main__':
    build_all(build, [(family, *weight) for family in STYLES for weight in PEN.items()])
