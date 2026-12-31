"""Builds the font of the Safaitic letters in two weights from the strokes in letters.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import sys
from pathlib import Path

from letters import LETTERS

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import DrawnFont, build_all  # noqa: E402

PEN = {400: 34, 700: 52}  # half its width in each weight
SIDE = 66  # room on either side of a letter


def build(weight, half):
    """One weight of the font."""
    font = DrawnFont('Safaitic', weight)
    for letter, strokes in LETTERS.items():
        font.draw(f'u{ord(letter):05X}', strokes, half, SIDE, ord(letter))
    font.save(Path(__file__).parent.parent)


if __name__ == '__main__':
    build_all(build, PEN.items())
