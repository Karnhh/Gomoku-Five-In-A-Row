"""Builds the font of the Safaitic letters in two weights from the strokes in letters.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import sys
from pathlib import Path

from letters import LETTERS

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import DrawnFont  # noqa: E402

for weight, style, half in ((400, 'Regular', 34), (700, 'Bold', 52)):
    font = DrawnFont('Safaitic', weight, style)
    for letter, strokes in LETTERS.items():
        font.draw(f'u{ord(letter):05X}', strokes, half, 66, ord(letter))
    font.save(Path(__file__).parent.parent)
