"""Builds the font Kulitan in two weights from the strokes in letters.py: a glyph for every syllable the site shows. The
texts have the letters of Baybayin (../kulitan.ts); the font swaps them for the syllables of this script.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from letters import LETTERS, sign

HERE = Path(__file__).parent
I18N = HERE.parents[1]
sys.path.append(str(I18N))
from drawn_font import DrawnFont, edges  # noqa: E402
from strokes import curved, moved  # noqa: E402

VOWELS = 'ᜀᜁᜂ'
CLOSING = '᜔'
# a letter with its sign and the letters of its vowel, then the consonant that closes the syllable
SYLLABLE = re.compile(f'([ᜀ-ᜐ])([ᜒᜓ]?)([{VOWELS}]*)(?:([ᜀ-ᜐ]){CLOSING})?|([ᜀ-ᜐ]){CLOSING}')
SHAPES = {letter: curved(strokes) for letter, strokes in LETTERS.items()}
UPPER, LOWER = 0.82, 0.7  # the two rows of a closed syllable
GAP = 1.2


def shown():
    """The syllables of the texts and of the name in the menu."""
    files = (I18N.parent / 'locales/pam-x-kulitan').glob('*.json')
    texts = [text for file in files for text in json.loads(file.read_text()).values()]
    return sorted({found[0] for text in [*texts, (I18N / 'catalog.ts').read_text()] for found in SYLLABLE.finditer(text)})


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
    font = DrawnFont('Kulitan', weight)
    signs = {mark: f'u{ord(mark):04X}' for mark in 'ᜒᜓ᜔'}
    names = {letter: f'u{ord(letter):04X}' for letter in LETTERS} | signs
    for letter, strokes in SHAPES.items():
        font.draw(names[letter], strokes, half, 60, ord(letter))
    for mark, name in signs.items():
        font.blank(name, 0, ord(mark))
    font.blank('apart', 0, 0x200C)
    for number, syllable in enumerate(sorted((s for s in SYLLABLES if len(s) > 1), key=len, reverse=True)):
        font.draw(f'syllable{number}', draw(syllable), half, 60)
        font.join([names[part] for part in syllable], f'syllable{number}')
    font.save(HERE.parent)


SYLLABLES = shown()
if __name__ == '__main__':
    (HERE / 'syllables.txt').write_text('\n'.join(SYLLABLES) + '\n')  # for the tests
    with ProcessPoolExecutor() as pool:
        for job in [pool.submit(build, 400, 30), pool.submit(build, 700, 48)]:
            job.result()
