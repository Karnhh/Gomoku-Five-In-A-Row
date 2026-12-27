"""A font of drawn letters, for the scripts without an open font. The strokes of the letters are in strokes.py's form."""
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

from strokes import ROUND, curves, flatten, outlines

HEIGHT = 698  # as the capitals of IBM Plex Sans, in a thousandth of the font size


def edges(strokes):
    """How far a letter reaches to the left and to the right of its stave."""
    xs = []
    for stroke in strokes:
        if isinstance(stroke, tuple):
            _, x, _, r = stroke
            xs += [x - r, x + r]
        else:
            xs += [x for x, _ in flatten(stroke)]
    return min(xs), max(xs)


class DrawnFont:
    """One weight of a font. `larger` is how much the page enlarges it, so that its lines keep their height."""

    def __init__(self, family, weight, style, larger=1, nib=ROUND):
        self.family, self.weight, self.style, self.larger, self.nib = family, weight, style, larger, nib
        self.glyphs, self.widths, self.characters, self.joins, self.features = {}, {}, {}, [], ''
        self.blank('.notdef', 500)
        self.blank('space', 330, 0x20, 0xA0)

    def blank(self, name, width, *codes):
        self._add(name, TTGlyphPen(None).glyph(), width, codes)

    def draw(self, name, strokes, half, side, *codes, reach=None):
        """Adds a letter from strokes `half` a pen wide on each side, with `side` as room on either side of it.
        `reach` is its left and right edge, if parts of it may stand above or below its neighbors."""
        scale = (HEIGHT - 2 * half) / 10
        left, right = reach or edges(strokes)
        pen = TTGlyphPen(None)
        to_quadratic = Cu2QuPen(pen, 0.8)
        for line in outlines(strokes, half, scale, self.nib):
            pieces = curves(line + [side + half - left * scale, half])
            to_quadratic.moveTo(tuple(pieces[0][0]))
            for _, a, b, end in pieces:
                to_quadratic.curveTo(tuple(a), tuple(b), tuple(end))
            to_quadratic.closePath()
        self._add(name, pen.glyph(), round((right - left) * scale + 2 * half + 2 * side), codes)

    def join(self, names, into):
        """Shows the glyphs `names`, one after another, as `into`."""
        self.joins.append(f"sub {' '.join(names)} by {into};")

    def _add(self, name, drawn, width, codes):
        self.glyphs[name], self.widths[name] = drawn, width
        self.characters.update({code: name for code in codes})

    def save(self, folder):
        fb = FontBuilder(1000, isTTF=True)
        fb.setupGlyphOrder(list(self.glyphs))
        fb.setupCharacterMap(self.characters)
        fb.setupGlyf(self.glyphs)
        table = fb.font['glyf']
        fb.setupHorizontalMetrics({g: (self.widths[g], getattr(table[g], 'xMin', 0) or 0) for g in self.glyphs})
        # on the page as IBM Plex Sans Thai, whose lines it shares
        top, foot = round(1116 / self.larger), round(-534 / self.larger)
        fb.setupHorizontalHeader(ascent=top, descent=foot)
        fb.setupNameTable({
            'copyright': 'Drawn for the Gomoku site after the shapes of the inscriptions',
            'familyName': self.family, 'styleName': self.style, 'fullName': f'{self.family} {self.style}',
            'uniqueFontIdentifier': f'{self.family} {self.style} 1.0',
            'psName': f"{self.family.replace(' ', '')}-{self.style}", 'version': 'Version 1.0',
        })
        bold = self.weight == 700
        fb.setupOS2(sTypoAscender=top, sTypoDescender=foot, sTypoLineGap=0, usWinAscent=top, usWinDescent=-foot,
                    usWeightClass=self.weight, sCapHeight=HEIGHT, fsSelection=0x20 if bold else 0x40)
        fb.setupPost()
        fb.font['head'].macStyle = int(bold)
        full = CmapSubtable.newSubtable(12)  # for the tests; a copy, or it is merged with format 4
        full.platformID, full.platEncID, full.language, full.cmap = 3, 10, 0, dict(self.characters)
        if not any(table.format == 12 for table in fb.font['cmap'].tables):
            fb.font['cmap'].tables.append(full)
        if self.joins:
            self.features += f"feature ccmp {{ {' '.join(self.joins)} }} ccmp;"
        if self.features:
            addOpenTypeFeaturesFromString(fb.font, self.features)
        fb.font.flavor = 'woff2'
        fb.font.save(folder / f"{self.family.replace(' ', '-').lower()}-{self.weight}.woff2")
