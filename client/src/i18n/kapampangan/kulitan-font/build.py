"""Builds the font Kulitan in two weights from the strokes in letters.py: a glyph for every syllable the site shows. The
texts have the letters of Baybayin (../kulitan.ts); the font swaps them for the syllables of this script.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import re
import sys
from pathlib import Path

from letters import LETTERS, sign

HERE = Path(__file__).parent
sys.path.append(str(HERE.parents[1]))
from drawn_font import DrawnFont, build_all, edges  # noqa: E402
from shown import shown  # noqa: E402
from strokes import curved, moved  # noqa: E402

VOWELS = 'ᜀᜁᜂ'
CLOSING = '᜔'
# a letter with its sign and the letters of its vowel, then the consonant that closes the syllable
SYLLABLE = re.compile(f'([ᜀ-ᜐ])([ᜒᜓ]?)([{VOWELS}]*)(?:([ᜀ-ᜐ]){CLOSING})?|([ᜀ-ᜐ]){CLOSING}')
SHAPES = {letter: curved(strokes) for letter, strokes in LETTERS.items()}
UPPER, LOWER = 0.82, 0.7  # the two rows of a closed syllable
GAP = 1.2  # between the letters of a row
PEN = {400: 30, 700: 48}  # half its width in each weight
SIDE = 60  # room on either side of a sign


def row(syllable):
    """The strokes of a syllable without the consonant below it."""
    first, mark, vowels = syllable
    strokes = list(SHAPES[first])
    if mark:
        strokes += curved(sign(mark, *edges(strokes)))
    for vowel in vowels:
        strokes += moved(SHAPES[vowel], edges(strokes)[1] + GAP, 0)
    return strokes


def draw(syllable):
    """The strokes of a syllable, or of a consonant without a vowel."""
    first, mark, vowels, last, alone = SYLLABLE.fullmatch(syllable).groups()
    if alone:
        return moved(SHAPES[alone], 0, 0, UPPER)
    if not last:
        return row((first, mark, vowels))
    above, below = moved(row((first, mark, vowels)), 0, 3.3, UPPER), moved(SHAPES[last], 0, 0, LOWER)
    left, right = edges(above)
    low, high = edges(below)
    return above + moved(below, (left + right - low - high) / 2, -4.6)


def build(weight, half):
    """One weight of the font."""
    font = DrawnFont('Kulitan', weight)
    signs = {mark: f'u{ord(mark):04X}' for mark in 'ᜒᜓ᜔'}
    names = {letter: f'u{ord(letter):04X}' for letter in LETTERS} | signs
    for letter, strokes in SHAPES.items():
        font.draw(names[letter], strokes, half, SIDE, ord(letter))
    for mark, name in signs.items():
        font.blank(name, 0, ord(mark))
    font.blank('apart', 0, 0x200C)
    for number, syllable in enumerate(sorted((s for s in SYLLABLES if len(s) > 1), key=len, reverse=True)):
        font.draw(f'syllable{number}', draw(syllable), half, SIDE)
        font.join([names[part] for part in syllable], f'syllable{number}')
    font.save(HERE.parent)


SYLLABLES = shown('pam-x-kulitan', SYLLABLE)
if __name__ == '__main__':
    (HERE / 'syllables.txt').write_text('\n'.join(SYLLABLES) + '\n')  # for the tests
    build_all(build, PEN.items())
