"""Builds the font Tigalari in two weights from the strokes in letters.py: a glyph for every syllable the site shows, since
browsers do not know yet how the letters of this script join.

    pip install fonttools brotli numpy contourpy
    python3 build.py
"""
import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from letters import CONSONANTS, VOWELS, ending, ra, repha, virama, vowel_sign, ya

HERE = Path(__file__).parent
I18N = HERE.parents[1]
sys.path.append(str(I18N))
from drawn_font import DrawnFont, edges  # noqa: E402
from strokes import curved, moved  # noqa: E402


def named(names, first):
    return {chr(first + i): name for i, name in enumerate(names.split(', ')) if name != '-'}


LETTERS = named('A, AA, I, II, U, UU, VOCALIC R, -, -, -, -, EE, -, -, AI, -, OO, AU', 0x11380) | named(
    'KA, KHA, GA, GHA, NGA, CA, CHA, JA, JHA, NYA, TTA, TTHA, DDA, DDHA, NNA, TA, THA, DA, DHA, NA, PA, PHA, BA, BHA, MA, YA, RA, '
    'LA, VA, SHA, SSA, SA, HA, LLA', 0x11392)
SIGNS = named('AA, I, II, U, UU, VOCALIC R, -, -, -, -, EE, -, -, AI, -, OO, AU', 0x113B8)
ENDINGS = named('ANUSVARA, VISARGA', 0x113CC)
VIRAMA, CONJOINER, REPHA = '\U000113CE', '\U000113D0', '\U000113D1'
CONSONANT = '[\U00011392-\U000113B3]'
SYLLABLE = re.compile(
    f'({REPHA}?)({CONSONANT}(?:{CONJOINER}{CONSONANT})*)([{"".join(SIGNS)}]?)({VIRAMA}?)([{"".join(ENDINGS)}]?)'
    f'|([\U00011380-\U00011391])([{"".join(ENDINGS)}]?)')
SHAPES = {name: curved(strokes) for name, strokes in CONSONANTS.items()}
SMALLER = 0.6  # a letter under another one


def shown():
    """The syllables of the texts and of the name in the menu."""
    texts = [text for file in (I18N.parent / 'locales/tcy-Tutg').glob('*.json') for text in json.loads(file.read_text()).values()]
    return sorted({found[0] for text in [*texts, (I18N / 'catalog.ts').read_text()] for found in SYLLABLE.finditer(text)})


def ended(strokes, sign):
    return strokes + (ending(ENDINGS[sign], edges(strokes)[1]) if sign else [])


def draw(syllable):
    """The strokes of a syllable."""
    begins_with_r, consonants, sign, silent, end, vowel, vowel_end = SYLLABLE.fullmatch(syllable).groups()
    if vowel:
        return ended(curved(VOWELS[LETTERS[vowel]]), vowel_end)
    first, *others = [LETTERS[letter] for letter in consonants.split(CONJOINER)]
    strokes = list(SHAPES[first])
    left, right = edges(strokes)
    middle, foot = (left + right) / 2, 0
    for other in others:
        if other == 'YA':
            strokes += curved(ya(right))
            right += 3.8
        elif other == 'RA':
            strokes += curved(ra(left, right))
            left -= 1.8
            foot = min(foot, -1.8)
        else:
            below = moved(SHAPES[other], 0, 0, SMALLER)
            low, high = edges(below)
            foot = -6.0 if foot > -5 else foot - 4
            strokes += moved(below, middle - (low + high) / 2, foot)
    if begins_with_r:
        strokes += curved(repha(middle))
    if sign:
        strokes += curved(vowel_sign(SIGNS[sign], left, right, foot))
    if silent:
        strokes += curved(virama(right))
    return ended(strokes, end)


def build(weight, half):
    font = DrawnFont('Tigalari', weight)
    names = {letter: f'u{ord(letter):05X}' for letter in [*LETTERS, *SIGNS, *ENDINGS, VIRAMA, CONJOINER, REPHA]}
    for letter in LETTERS:
        font.draw(names[letter], draw(letter), half, 60, ord(letter))
    for sign in [*SIGNS, *ENDINGS, VIRAMA, CONJOINER, REPHA]:
        font.blank(names[sign], 0, ord(sign))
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
