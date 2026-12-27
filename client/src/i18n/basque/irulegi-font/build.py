"""Builds the font Irulegi in two weights from the strokes in letters.py. A full-width letter is a sign of its own, or a
part of one: ｋ and ｏ together are the sign ko.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import sys
from pathlib import Path

from letters import SIGNS

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import DrawnFont  # noqa: E402

FULL_WIDTH = 0xFEE0

for weight, style, half in ((400, 'Regular', 36), (700, 'Bold', 56)):
    font = DrawnFont('Irulegi', weight, style)
    names = {letter: f'letter{ord(letter)}' for letter in ''.join(SIGNS)}
    for letter, name in names.items():
        font.draw(name, SIGNS.get(letter) or SIGNS[f'{letter}e'], half, 62, ord(letter) + FULL_WIDTH)
    for sign, strokes in SIGNS.items():
        if len(sign) == 2:
            font.draw(sign, strokes, half, 62)
            font.join([names[letter] for letter in sign], sign)
    font.save(Path(__file__).parent.parent)
