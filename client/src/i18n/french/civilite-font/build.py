"""Builds the font Civilité in two weights from the strokes in letters.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import sys
import unicodedata
from pathlib import Path

import numpy as np
from letters import ACCENTED, ACCENTS, CAPITALS, DIGITS, LAST, SIGNS, SMALL

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import DrawnFont, edges  # noqa: E402
from strokes import broad  # noqa: E402

PEN = broad(38, 0.3)


def smooth(points):
    """A curve through the points (Catmull-Rom), drawn anew behind each None."""
    line, part = [], []
    for point in [*points, None]:
        if point:
            part.append(point)
            continue
        p = np.array([part[0], *part, part[-1]], float)
        for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
            for t in np.linspace(0, 1, 12, endpoint=False):
                at = 2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3
                line.append(tuple(at / 2))
        line.append(part[-1])
        part = part[-1:]
    return line


def moved(strokes, x, y):
    return [[point and (point[0] + x, point[1] + y) for point in stroke] for stroke in strokes]


def middle(strokes):
    left, right = reach(strokes)
    return (left + right) / 2


def reach(strokes):
    """The edges of the part between the lines: tails and loops may stand under and over the next letter."""
    xs = [x for stroke in strokes for x, y in smooth(stroke) if 0 <= y <= 5.6]
    return (min(xs), max(xs)) if xs else edges([smooth(stroke) for stroke in strokes])


def accented(letter):
    base, accent = unicodedata.normalize('NFD', letter)
    below = accent == '\u0327'
    strokes = CAPITALS.get(base) or SMALL.get({'i': 'ı'}.get(base, base))
    return strokes + moved(ACCENTS[accent], middle(strokes), 0 if below or base.islower() else 3.4)


LETTERS = {
    **SMALL, **CAPITALS, **DIGITS, **SIGNS,
    'i': SMALL['ı'] + moved(ACCENTS['\u0307'], 0.9, 0),
    'j': SMALL['ȷ'] + moved(ACCENTS['\u0307'], 0.8, 0),
    'œ': SMALL['o'] + moved(SMALL['e'], 2.7, 0),
    'æ': SMALL['a'][:1] + moved(SMALL['e'], 2.7, 0),
    **{letter: accented(letter) for letter in ACCENTED},
}

for weight, style, half in ((400, 'Regular', 46), (700, 'Bold', 64)):
    font = DrawnFont('Civilite', weight, style, nib=PEN)
    font.blank('space', 270, 0x20, 0xA0)

    def add(name, strokes, *codes):
        font.draw(name, [smooth(stroke) for stroke in strokes], half, 20, *codes, reach=reach(strokes))

    for letter, strokes in LETTERS.items():
        add(f'u{ord(letter):04X}', strokes, ord(letter))
    for letter, strokes in LAST.items():
        add(f'u{ord(letter):04X}.last', strokes)
    # a long s inside words, a round one at their end, and flourishes on the last letters
    letters = ' '.join(f'u{ord(letter):04X}' for letter in LETTERS if letter.isalpha())
    font.features = f"""
      @letters = [{letters}];
      feature calt {{
        sub u0073' @letters by u017F;
      }} calt;
      feature calt {{
        ignore sub [u006E u0074]' @letters;
        sub @letters [u006E u0074]' by [u006E.last u0074.last];
      }} calt;"""
    font.save(Path(__file__).parent.parent)
