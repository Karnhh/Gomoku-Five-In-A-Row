"""Builds the font Civilité in two weights from the strokes in letters.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import sys
import unicodedata
from pathlib import Path

from letters import ACCENTED, ACCENTS, CAPITALS, DIGITS, LAST, SIGNS, SMALL

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import DrawnFont, build_all, edges  # noqa: E402
from strokes import broad, moved, smooth  # noqa: E402

PEN = broad(38, 0.3)


def middle(strokes):
    """The place where an accent stands."""
    left, right = reach(strokes)
    return (left + right) / 2


def reach(strokes):
    """The edges of the part between the lines: tails and loops may stand under and over the next letter."""
    xs = [x for stroke in strokes for x, y in smooth(stroke) if 0 <= y <= 5.6]
    return (min(xs), max(xs)) if xs else edges([smooth(stroke) for stroke in strokes])


def accented(letter):
    """The strokes of a letter with its accent, or with the cedilla below it."""
    base, accent = unicodedata.normalize('NFD', letter)
    below = accent == '\u0327'
    strokes = CAPITALS.get(base) or SMALL.get({'i': 'ı'}.get(base, base))
    return strokes + moved(ACCENTS[accent], middle(strokes), 0 if below or base.islower() else 3.4)


# every letter of the font by its character
LETTERS = {
    **SMALL, **CAPITALS, **DIGITS, **SIGNS,
    'i': SMALL['ı'] + moved(ACCENTS['\u0307'], 0.9, 0),
    'j': SMALL['ȷ'] + moved(ACCENTS['\u0307'], 0.8, 0),
    'œ': SMALL['o'] + moved(SMALL['e'], 2.7, 0),
    'æ': SMALL['a'][:1] + moved(SMALL['e'], 2.7, 0),
    **{letter: accented(letter) for letter in ACCENTED},
}

HALF = {400: 46, 700: 64}  # half the width of the pen in each weight
SIDE = 20  # room on either side of a letter
# a long s inside words, a round one at their end, and flourishes on the last letters
ENDINGS = f"""
      @letters = [{' '.join(f'u{ord(letter):04X}' for letter in LETTERS if letter.isalpha())}];
      feature calt {{
        sub u0073' @letters by u017F;
      }} calt;
      feature calt {{
        ignore sub [u006E u0074]' @letters;
        sub @letters [u006E u0074]' by [u006E.last u0074.last];
      }} calt;"""


def build(weight, half):
    """One weight of the font."""
    font = DrawnFont('Civilite', weight, larger=1.24, nib=PEN)
    font.blank('space', 270, 0x20, 0xA0)

    def add(name, strokes, *codes):
        """Adds a letter, or one that only the rules of the font show."""
        font.draw(name, [smooth(stroke) for stroke in strokes], half, SIDE, *codes, reach=reach(strokes))

    for letter, strokes in LETTERS.items():
        add(f'u{ord(letter):04X}', strokes, ord(letter))
    for letter, strokes in LAST.items():
        add(f'u{ord(letter):04X}.last', strokes)
    font.features = ENDINGS
    font.save(Path(__file__).parent.parent)


if __name__ == '__main__':
    build_all(build, HALF.items())
