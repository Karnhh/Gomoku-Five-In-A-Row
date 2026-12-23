"""Builds the two weights of the Lai Sue Thai font from the strokes in letters.py.

    pip install fonttools brotli numpy contourpy
    python3 build.py

The text stays in ordinary Thai characters, in the order they are typed. The font puts ิ ี ึ ื ุ ู in
front of the consonant, where the inscription has them. A cluster is marked with U+0E3A (กฺลิ้ง), as
in a dictionary: its vowel goes in front of both consonants.
"""
import math
from pathlib import Path

import contourpy
import numpy as np
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

from letters import G as LETTERS

HEIGHT = 570  # of a letter, in a thousandth of the font size
SIDE = 48  # room on either side of a letter
NARROW_SIDE = {'ะ': (40, 48), 'า': (20, 48), 'ำ': (20, 48), 'เ': (52, 30), 'แ': (52, 30), 'โ': (48, 30), 'ไ': (30, 30), 'ใ': (34, 30)}
TONES = '่้'
FRONT_VOWELS = 'ิีืุู'  # ึ looks like ื
CONSONANTS = [c for c in LETTERS if 'ก' <= c <= 'อ']


# ---- from strokes to outlines ----

def flatten(points):
    """A stroke as a fine polyline, its corners rounded."""
    closed = points[-1] == 'z'
    p = [(*q, 0) if len(q) == 2 else q for q in (points[:-1] if closed else points)]
    n = len(p)
    out = []
    for i, (x, y, radius) in enumerate(p):
        if radius == 0 or (not closed and i in (0, n - 1)):
            out.append((x, y))
            continue
        corner = np.array((x, y), float)
        before, after = p[i - 1], p[(i + 1) % n]
        to_before = np.array(before[:2], float) - corner
        to_after = np.array(after[:2], float) - corner
        length_before, length_after = np.hypot(*to_before), np.hypot(*to_after)
        if min(length_before, length_after) < 1e-6:
            out.append((x, y))
            continue
        to_before /= length_before
        to_after /= length_after
        if to_before @ to_after < -0.9999:  # a straight line has no corner
            out.append((x, y))
            continue
        # two rounded neighbors share the line between them
        cut = min(radius, length_before * (0.4995 if before[2] else 0.999), length_after * (0.4995 if after[2] else 0.999))
        start, end = corner + to_before * cut, corner + to_after * cut
        a, b = start - to_before * cut * 0.6, end - to_after * cut * 0.6
        for t in np.linspace(0, 1, 25):
            out.append(tuple(start * (1 - t) ** 3 + 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + end * t**3))
    if closed:
        out.append(out[0])
    return np.array(out)


def polylines(strokes, least_ring):
    for stroke in strokes:
        if isinstance(stroke, tuple):
            _, x, y, r = stroke
            if r > 0.5:
                r = max(r, least_ring)  # a bold ring keeps its hole
            a = np.linspace(0, 2 * math.pi, 49)
            yield np.c_[x + r * np.cos(a), y + r * np.sin(a)]
        else:
            yield flatten(stroke)


def outlines(strokes, half, scale):
    """The edge of all strokes together: every point at `half` a stroke's width from the nearest one."""
    pieces = []
    for line in polylines(strokes, (half + 17) / scale):
        line = line * scale
        line = line[np.r_[True, np.hypot(*np.diff(line, axis=0).T) > 1e-6]]
        pieces.append(np.c_[line[:-1], line[1:]])
    pieces = np.vstack(pieces)
    low = pieces.reshape(-1, 2).min(0) - half - 12
    high = pieces.reshape(-1, 2).max(0) + half + 12
    xs, ys = np.arange(low[0], high[0], 3.0), np.arange(low[1], high[1], 3.0)
    gx, gy = np.meshgrid(xs, ys)
    distance = np.full(gx.shape, 1e9)
    for x0, y0, x1, y1 in pieces:
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((gx - x0) * dx + (gy - y0) * dy) / (dx * dx + dy * dy), 0, 1)
        distance = np.minimum(distance, np.hypot(gx - x0 - t * dx, gy - y0 - t * dy))
    lines = contourpy.contour_generator(xs, ys, distance, line_type='Separate').lines(half)
    return [line for line in lines if len(line) > 8]


# ---- from fine polylines to a few curves (Schneider's method) ----

def curves(line, tolerance=1.1):
    line = line[:-1] if np.allclose(line[0], line[-1]) else line
    along = np.r_[0, np.cumsum(np.hypot(*(np.roll(line, -1, 0) - line).T))]
    count = max(24, int(along[-1] / 4))
    ring = np.vstack([line, line[:1]])
    at = np.linspace(0, along[-1], count, endpoint=False)
    p = np.c_[np.interp(at, along, ring[:, 0]), np.interp(at, along, ring[:, 1])]
    into, out_of = p - np.roll(p, 2, 0), np.roll(p, -2, 0) - p
    turn = np.abs(np.arctan2(into[:, 0] * out_of[:, 1] - into[:, 1] * out_of[:, 0], (into * out_of).sum(1)))
    corners = [i for i in range(count) if turn[i] > 0.75 and turn[i] == max(turn[(i + j) % count] for j in range(-3, 4))]
    smooth = not corners
    if smooth:  # start on a straight part
        corners = [int(np.argmin(turn + np.roll(turn, 3) + np.roll(turn, -3)))]
    found = []
    for a, b in zip(corners, corners[1:] + [corners[0] + count]):
        part = p[[i % count for i in range(a, b + 1)]]
        start, end = part[1] - part[0], part[-2] - part[-1]
        if smooth:
            start = part[1] - part[-2]
            end = -start
        found += fit(part, start / np.hypot(*start), end / np.hypot(*end), tolerance)
    return found


def fit(p, start, end, tolerance):
    if len(p) == 2:
        third = np.hypot(*(p[1] - p[0])) / 3
        return [(p[0], p[0] + start * third, p[1] + end * third, p[1])]
    u = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    u /= u[-1]
    for _ in range(6):
        t = u[:, None]
        b0, b1, b2, b3 = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t**3
        a1, a2 = start * b1, end * b2
        rest = p - (p[0] * (b0 + b1) + p[-1] * (b2 + b3))
        c = np.array([[(a1 * a1).sum(), (a1 * a2).sum()], [(a1 * a2).sum(), (a2 * a2).sum()]])
        length = np.hypot(*(p[-1] - p[0]))
        handles = np.array([length / 3, length / 3])
        if abs(np.linalg.det(c)) > 1e-9:
            solved = np.linalg.solve(c, np.array([(a1 * rest).sum(), (a2 * rest).sum()]))
            if solved.min() > length * 1e-3 and solved.max() < length * 3:
                handles = solved
        b = np.array([p[0], p[0] + start * handles[0], p[-1] + end * handles[1], p[-1]])
        q = b[0] * b0 + b[1] * b1 + b[2] * b2 + b[3] * b3
        error = np.hypot(*(q - p).T)
        worst = int(error.argmax())
        if error[worst] < tolerance:
            return [tuple(b)]
        d1 = 3 * (1 - t) ** 2 * (b[1] - b[0]) + 6 * t * (1 - t) * (b[2] - b[1]) + 3 * t * t * (b[3] - b[2])
        d2 = 6 * (1 - t) * (b[2] - 2 * b[1] + b[0]) + 6 * t * (b[3] - 2 * b[2] + b[1])
        slope = (d1 * d1).sum(1) + ((q - p) * d2).sum(1)
        slope = np.where(np.abs(slope) > 1e-9, slope, 1)
        u = np.maximum.accumulate(np.clip(u - ((q - p) * d1).sum(1) / slope, 0, 1))
    worst = min(max(worst, 1), len(p) - 2)
    middle = p[worst - 1] - p[worst + 1]
    middle = middle / np.hypot(*middle)
    return fit(p[: worst + 1], start, middle, tolerance) + fit(p[worst:], -middle, end, tolerance)


def glyph(letter, half):
    strokes, width = LETTERS[letter]
    scale = (HEIGHT - 2 * half) / 10
    left, right = NARROW_SIDE.get(letter, (SIDE, SIDE))
    tone = letter in TONES
    pen = TTGlyphPen(None)
    to_quadratic = Cu2QuPen(pen, 0.8)
    for line in outlines(strokes, half, scale):
        pieces = curves(line + [0 if tone else left + half, half])
        to_quadratic.moveTo(tuple(pieces[0][0]))
        for _, a, b, end in pieces:
            to_quadratic.curveTo(tuple(a), tuple(b), tuple(end))
        to_quadratic.closePath()
    return pen.glyph(), 0 if tone else round(width * scale + 2 * half + left + right)


# ---- the font ----

def name(letter):
    return f'uni{ord(letter):04X}'


def shape(vowel):
    """The visible vowel, which stands in front; the typed one behind the consonant is empty."""
    return name(vowel) + '.front'


def features(widths):
    consonants = [name(c) for c in CONSONANTS]
    tones = [name(t) for t in TONES]
    typed_aa, ring_aa, e = name('า'), name('ำ'), name('เ')
    out = ['languagesystem DFLT dflt;', 'languagesystem thai dflt;']
    out.append(f"@C = [{' '.join(consonants)}];")
    out.append(f"@T = [{' '.join(tones)}];")
    out.append(f"@L = [{' '.join(t + '.left' for t in tones)}];")
    for v in FRONT_VOWELS:
        before = ' '.join(f'sub {c} by {shape(v)} {c};' for c in [*consonants, e])
        out.append(f'lookup before_{name(v)} {{ {before} }} before_{name(v)};')
    out.append(f'lookup ring {{ sub {typed_aa} by {ring_aa}; }} ring;')
    out.append('lookup aside { sub @T by @L; } aside;')
    for v in FRONT_VOWELS:
        put = f'lookup before_{name(v)}'
        out.append(
            f'lookup put_{name(v)} {{'
            f" sub {e}' {put} @C' cluster' @C' {name(v)}';"
            f" sub {e}' {put} @C' {name(v)}';"
            f" sub @C' {put} cluster' @C' {name(v)}';"
            f" sub @C' {put} {name(v)}';"
            f' }} put_{name(v)};'
        )
    # Browsers take ำ apart, with a tone mark between the ring and า or in front of both.
    out.append(
        'lookup am {'
        f" sub nikhahit @T' lookup aside {typed_aa}' lookup ring;"
        f" sub @T' lookup aside nikhahit' {typed_aa}' lookup ring;"
        f" sub nikhahit {typed_aa}' lookup ring;"
        ' } am;'
    )
    used = ' '.join(f'lookup put_{name(v)};' for v in FRONT_VOWELS)
    out.append(f'feature ccmp {{ {used} lookup am; }} ccmp;')
    for t in tones:
        out.append(f'markClass {t} <anchor 0 0> @top; markClass {t}.left <anchor 95 0> @top;')
    places = ' '.join(f'pos base {c} <anchor {round(widths[c] * 0.55)} 0> mark @top;' for c in consonants)
    out.append(f'feature mark {{ {places} }} mark;')
    letters = ' '.join([*consonants, *(shape(v) for v in FRONT_VOWELS), *(name(c) for c in 'ะาำเแโไใ'), 'unseen'])
    # The empty glyphs count as marks, so that a tone behind them still finds its consonant.
    marks = ' '.join([*(f'{t} {t}.left' for t in tones), *(name(v) for v in FRONT_VOWELS), 'cluster', 'nikhahit'])
    out.append(f'table GDEF {{ GlyphClassDef [{letters}], , [{marks}], ; }} GDEF;')
    return '\n'.join(out)


def build(weight, style, half):
    glyphs, widths, characters = {}, {}, {}

    def add(glyph_name, drawn, width, *codes):
        glyphs[glyph_name], widths[glyph_name] = drawn, width
        characters.update({code: glyph_name for code in codes})

    def empty(glyph_name, *codes):
        add(glyph_name, TTGlyphPen(None).glyph(), 0, *codes)

    add('.notdef', TTGlyphPen(None).glyph(), 500)
    for letter in LETTERS:
        if letter in FRONT_VOWELS:
            add(shape(letter), *glyph(letter, half))
            empty(name(letter), ord(letter))
        else:
            add(name(letter), *glyph(letter, half), ord(letter))
    characters[ord('ึ')] = name('ื')
    for tone in TONES:  # stands further left, beside the ring of ำ
        add(name(tone) + '.left', glyphs[name(tone)], 0)
    empty('unseen', 0x200B, 0x200C, 0x200D, 0x2060)
    empty('cluster', 0x0E3A)
    empty('nikhahit', 0x0E4D)

    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(characters)
    fb.setupGlyf(glyphs)
    table = fb.font['glyf']
    fb.setupHorizontalMetrics({g: (widths[g], getattr(table[g], 'xMin', 0) or 0) for g in glyphs})
    fb.setupHorizontalHeader(ascent=1116, descent=-534)  # as IBM Plex Sans Thai, whose lines it shares
    fb.setupNameTable({
        'copyright': 'Drawn for the Gomoku site after the letters of the Sukhothai age',
        'familyName': 'Lai Sue Thai', 'styleName': style, 'fullName': f'Lai Sue Thai {style}',
        'uniqueFontIdentifier': f'Lai Sue Thai {style} 1.0', 'psName': f'LaiSueThai-{style}', 'version': 'Version 1.0',
    })
    bold = weight == 700
    fb.setupOS2(sTypoAscender=1116, sTypoDescender=-534, sTypoLineGap=0, usWinAscent=1116, usWinDescent=534,
                usWeightClass=weight, sxHeight=HEIGHT, sCapHeight=698, fsSelection=0x20 if bold else 0x40)
    fb.setupPost()
    fb.font['head'].macStyle = int(bold)
    full = CmapSubtable.newSubtable(12)  # for lai-sue-thai.test.ts; a copy, or it is merged with format 4
    full.platformID, full.platEncID, full.language, full.cmap = 3, 10, 0, dict(characters)
    fb.font['cmap'].tables.append(full)
    addOpenTypeFeaturesFromString(fb.font, features(widths))
    fb.font.flavor = 'woff2'
    fb.font.save(Path(__file__).parent.parent / f'lai-sue-thai-{weight}.woff2')


if __name__ == '__main__':
    build(400, 'Regular', 35)
    build(700, 'Bold', 48)
