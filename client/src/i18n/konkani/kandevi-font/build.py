"""Builds the font Kandevi in two weights from the strokes in letters.py: a glyph for every syllable the site shows.
The texts are those in Devanagari; the font swaps their letters for the syllables of this script.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from letters import HEAD, LETTERS, TICK, dot, ra, signs, ya

HERE = Path(__file__).parent
I18N = HERE.parents[1]
sys.path.append(str(I18N))
from drawn_font import DrawnFont, edges  # noqa: E402
from strokes import moved, smooth  # noqa: E402

CONSONANT = '[क-हऱळ]'
SYLLABLE = re.compile(f'({CONSONANT}(?:्{CONSONANT})*)([ा-ौॅॉृ]|्)?([ंँ])?|(अॅ|[अ-औऍऑऋ])([ंँ])?')
SMALLER = 0.56  # a letter under another one


def shown():
    """The syllables of the texts and of the name in the menu."""
    texts = [text for file in (I18N.parent / 'locales/kok').glob('*.json') for text in json.loads(file.read_text()).values()]
    return sorted({found[0] for text in [*texts, (I18N / 'catalog.ts').read_text()] for found in SYLLABLE.finditer(text)})


def under(letter, middle):
    strokes = moved(LETTERS[letter], 0, 0, SMALLER)
    left, right = edges(strokes)
    return moved(strokes, middle - (left + right) / 2, -4.9)


def draw(syllable):
    """The strokes of a syllable."""
    consonants, sign, nasal, vowel, vowel_nasal = SYLLABLE.fullmatch(syllable).groups()
    if vowel:
        strokes = LETTERS['ए' if vowel == 'अॅ' else vowel]
        return strokes + (dot(*edges(strokes)) if vowel_nasal else [])
    first, *others = consonants.replace('्', '')
    strokes = list(LETTERS[first])
    if first in HEAD and sign not in ('ि', 'ी'):
        strokes += moved([TICK], HEAD[first], 0)
    left, right = edges([stroke for stroke in LETTERS[first]])
    for other in others:
        if other == 'य':
            strokes += ya(right)
            right += 3.6
        elif other in 'रऱ':
            strokes += ra(left, right)
            left, right = left - 1.8, right + 1.9
        else:
            strokes += under(other, (left + right) / 2)
    if sign:
        strokes += signs(left, right)[sign]
    return strokes + (dot(left, right) if nasal else [])


def curved(strokes):
    return [stroke if isinstance(stroke, tuple) else smooth(stroke) for stroke in strokes]


def build(weight, style, half):
    font = DrawnFont('Kandevi', weight, style)
    parts = [*LETTERS, *signs(0, 0), 'ं', 'ँ']
    names = {part: f'u{ord(part):04X}' for part in parts}
    for part in parts:  # alone, for a syllable that is not in the font yet
        strokes = draw(part) if part in LETTERS else signs(0, 0).get(part) or dot(0, 0)
        font.draw(names[part], curved(strokes), half, 60, ord(part))
    for number, syllable in enumerate(syllable for syllable in SYLLABLES if len(syllable) > 1):
        font.draw(f'syllable{number}', curved(draw(syllable)), half, 60)
        font.join([names[part] for part in syllable], f'syllable{number}')
    font.save(HERE.parent)


SYLLABLES = shown()
if __name__ == '__main__':
    (HERE / 'syllables.txt').write_text('\n'.join(SYLLABLES) + '\n')  # for the tests
    with ProcessPoolExecutor() as pool:
        for job in [pool.submit(build, 400, 'Regular', 30), pool.submit(build, 700, 'Bold', 48)]:
            job.result()
