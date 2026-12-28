"""Builds the font of the Marshallese letters m̧, n̄ and o̧ in the four weights of the site's font.

    pip install fonttools brotli
    python3 build.py

Unicode has no single characters for them, only a letter and a mark behind it. The site's font has no mark for below,
and Chrome puts those of many devices beside the letter. Here each pair is one glyph, put together from the letters,
the ç's cedilla and the macron of IBM Plex Sans Thai (LICENSE.txt), so that they look like the letters around them.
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

SOURCE = 'from IBM Plex Sans Thai, Copyright 2019 IBM Corp., SIL Open Font License 1.1'
PLEX = FOLDER.parents[3] / 'node_modules/@fontsource/ibm-plex-sans-thai/files'
BELOW, ABOVE = 0x327, 0x304
PAIRS = {'m': BELOW, 'M': BELOW, 'o': BELOW, 'O': BELOW, 'n': ABOVE, 'N': ABOVE}
SIGNS = {BELOW: '¸', ABOVE: '¯'}
MACRON_ON_CAPITALS = 170  # as much higher as on the Ō of the same design


class Letters:
    """The glyphs of one weight of the site's font."""

    def __init__(self, weight):
        font = TTFont(PLEX / f'ibm-plex-sans-thai-latin-{weight}-normal.woff2')
        self.glyphs, self.names = font.getGlyphSet(), font.getBestCmap()

    def __getitem__(self, character):
        return self.glyphs[self.names[ord(character)]]

    def middle(self, character):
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

    def drawn(self, *parts):
        """One glyph from characters and how far each is moved."""
        pen = TTGlyphPen(None)
        for character, right, up in parts:
            outline = DecomposingRecordingPen(self.glyphs)
            self[character].draw(outline)
            outline.replay(TransformPen(pen, (1, 0, 0, 1, round(right), up)))
        return pen.glyph()


def build(weight):
    site, font, joins = Letters(weight), Font('Marshallese Marks', weight, SOURCE), []
    for mark, sign in SIGNS.items():
        at = site.stem(sign) if mark == BELOW else site.middle(sign)
        font.add(f'uni{mark:04X}', site.drawn((sign, -at, 0)), 0, mark)
    for letter, mark in PAIRS.items():
        middle, sign = site.middle(letter), SIGNS[mark]
        font.add(letter, site.drawn((letter, 0, 0)), site[letter].width, ord(letter))
        right = middle - (site.stem(sign) if mark == BELOW else site.middle(sign))
        up = MACRON_ON_CAPITALS if letter == 'N' else 0
        font.add(f'{letter}.marked', site.drawn((letter, 0, 0), (sign, right, up)), site[letter].width)
        joins.append(f'sub {letter} uni{mark:04X} by {letter}.marked;')
    font.features = f"feature ccmp {{ {' '.join(joins)} }} ccmp;"
    font.save(FOLDER)


if __name__ == '__main__':
    for weight in STYLES:
        build(weight)
