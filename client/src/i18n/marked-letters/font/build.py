"""Builds the font of letters with marks that the site's font lacks, in its four weights: ṭ and the other dotted letters of
Santali and Sanskrit, the ẍ of Mam, and the Marshallese m̧, n̄, o̧.

    pip install fonttools brotli
    python3 build.py

Unicode has no single characters for the Marshallese ones, only a letter and a mark behind it. The site's font has no mark
for below, and Chrome puts those of many devices beside the letter. Here each pair is one glyph, put together from the
letters, the cedilla, the macron and the dots of IBM Plex Sans (LICENSE.txt), so that they look like the letters around.
"""
import sys
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

FOLDER = Path(__file__).resolve().parents[1]
sys.path.append(str(FOLDER.parent))
from drawn_font import STYLES, Font  # noqa: E402

SOURCE = 'from IBM Plex Sans Thai and IBM Plex Sans, Copyright 2019 IBM Corp., SIL Open Font License 1.1'
PLEX = FOLDER.parents[3] / 'node_modules/@fontsource'
BELOW, ABOVE = 0x327, 0x304
PAIRS = {'m': BELOW, 'M': BELOW, 'o': BELOW, 'O': BELOW, 'n': ABOVE, 'N': ABOVE}
SIGNS = {BELOW: '¸', ABOVE: '¯'}
DOT_BELOW = '\u0323'  # stands in the middle under the place 0
DOTTED = dict(zip('tTdDhHlLmMnNrRsS', 'ṭṬḍḌḥḤḷḶṃṂṇṆṛṚṣṢ'))
DOTTED_ABOVE = {'n': ('ṅ', 790), 'N': ('Ṅ', 960)}  # the same dot, and how much higher it stands
LONG_DOTTED = {'r': 'ṝ', 'R': 'Ṝ'}  # with a line above and a dot below
ON_CAPITALS = 170  # how much higher a sign stands, as on the Ō of the same design
DOTS = '¨'
TWO_DOTS = {'x': 'ẍ', 'X': 'Ẍ'}


class Letters:
    """The Latin letters of one weight of the site's font."""

    def __init__(self, weight, name='ibm-plex-sans-thai'):
        font = TTFont(PLEX / name / f'files/{name}-latin-{weight}-normal.woff2')
        self.glyphs, self.names = font.getGlyphSet(), font.getBestCmap()

    def __getitem__(self, character):
        return self.glyphs[self.names[ord(character)]]

    def middle(self, character):
        """The middle of a letter, from the left edge of its room."""
        pen = BoundsPen(self.glyphs)
        self[character].draw(pen)
        return (pen.bounds[0] + pen.bounds[2]) / 2

    def stem(self, character):
        """Where a sign from below touches its letter: the middle of its top edge."""
        pen = DecomposingRecordingPen(self.glyphs)
        self[character].draw(pen)
        points = [point for _, args in pen.value for point in args if point]
        top = max(y for _, y in points)
        xs = [x for x, y in points if y == top]
        return (min(xs) + max(xs)) / 2

    def drawn(self, *parts, below=None):
        """One glyph from characters and how far each is moved; `below` is from other letters of this kind."""
        pen = TTGlyphPen(None)
        for letters, character, right, up in [(self, *part) for part in parts] + ([below] if below else []):
            outline = DecomposingRecordingPen(letters.glyphs)
            letters[character].draw(outline)
            outline.replay(TransformPen(pen, (1, 0, 0, 1, round(right), up)))
        return pen.glyph()


def build(weight):
    """One weight of the font."""
    site, font, joins = Letters(weight), Font('Marked Letters', weight, SOURCE), []
    sans = Letters(weight, 'ibm-plex-sans')
    for letter, dotted in DOTTED.items():
        dot = (sans, DOT_BELOW, site.middle(letter), 0)
        font.add(f'{letter}.dotted', site.drawn((letter, 0, 0), below=dot), site[letter].width, ord(dotted))
    for letter, (dotted, up) in DOTTED_ABOVE.items():
        dot = (sans, DOT_BELOW, site.middle(letter), up)
        font.add(f'{letter}.above', site.drawn((letter, 0, 0), below=dot), site[letter].width, ord(dotted))
    for letter, dotted in LONG_DOTTED.items():
        line = (SIGNS[ABOVE], site.middle(letter) - site.middle(SIGNS[ABOVE]), ON_CAPITALS if letter == 'R' else 0)
        dot = (sans, DOT_BELOW, site.middle(letter), 0)
        font.add(f'{letter}.long', site.drawn((letter, 0, 0), line, below=dot), site[letter].width, ord(dotted))
    for letter, dotted in TWO_DOTS.items():
        dots = (DOTS, site.middle(letter) - site.middle(DOTS), ON_CAPITALS if letter == 'X' else 0)
        font.add(f'{letter}.dieresis', site.drawn((letter, 0, 0), dots), site[letter].width, ord(dotted))
    for mark, sign in SIGNS.items():
        at = site.stem(sign) if mark == BELOW else site.middle(sign)
        font.add(f'uni{mark:04X}', site.drawn((sign, -at, 0)), 0, mark)
    for letter, mark in PAIRS.items():
        middle, sign = site.middle(letter), SIGNS[mark]
        font.add(letter, site.drawn((letter, 0, 0)), site[letter].width, ord(letter))
        right = middle - (site.stem(sign) if mark == BELOW else site.middle(sign))
        up = ON_CAPITALS if letter == 'N' else 0
        font.add(f'{letter}.marked', site.drawn((letter, 0, 0), (sign, right, up)), site[letter].width)
        joins.append(f'sub {letter} uni{mark:04X} by {letter}.marked;')
    font.features = f"feature ccmp {{ {' '.join(joins)} }} ccmp;"
    font.save(FOLDER)


if __name__ == '__main__':
    for weight in STYLES:
        build(weight)
