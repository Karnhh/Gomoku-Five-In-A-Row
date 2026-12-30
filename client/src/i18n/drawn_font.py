"""Fonts made for this site, for the scripts without an open font. The strokes of a letter are in strokes.py's form."""
from concurrent.futures import ProcessPoolExecutor

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

from strokes import ROUND, curves, flatten, outlines

# All sizes are in a thousandth of the font size.
HEIGHT = 698  # as the capitals of IBM Plex Sans
LINES = 1116, -534  # the top and the foot of a line: as IBM Plex Sans Thai, whose lines the pages share
STYLES = {400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold'}


def build_all(build, jobs):
    """Runs `build` with the arguments of every job, several at the same time."""
    with ProcessPoolExecutor() as pool:
        for job in [pool.submit(build, *arguments) for arguments in jobs]:
            job.result()


def enlarged(larger):
    """The top and the foot of a line in a font that the page shows `larger`, so that its lines keep their height."""
    return tuple(round(edge / larger) for edge in LINES)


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


def glyph(lines=()):
    """A glyph from the edges that strokes.outlines() finds, moved to their place. Without any it is empty."""
    pen = TTGlyphPen(None)
    to_quadratic = Cu2QuPen(pen, 0.8)
    for line in lines:
        pieces = curves(line)
        to_quadratic.moveTo(tuple(pieces[0][0]))
        for _, a, b, end in pieces:
            to_quadratic.curveTo(tuple(a), tuple(b), tuple(end))
        to_quadratic.closePath()
    return pen.glyph()


class Font:
    """One weight of a font, put together from its glyphs."""

    def __init__(self, family, weight, source='', lines=LINES, **measures):
        """`source` says after what it was drawn; `measures` are further fields of the table OS/2."""
        self.family, self.weight, self.source, self.lines, self.measures = family, weight, source, lines, measures
        self.glyphs, self.widths, self.characters, self.features = {}, {}, {}, ''
        self.blank('.notdef', 500)

    def add(self, name, drawn, width, *codes):
        """Adds a glyph for the characters `codes`; without any it is only for the rules of the font."""
        self.glyphs[name], self.widths[name] = drawn, width
        self.characters.update({code: name for code in codes})

    def blank(self, name, width, *codes):
        """Adds a glyph that shows nothing."""
        self.add(name, glyph(), width, *codes)

    def save(self, folder, file=None):
        """Writes the font, by its family and weight if `file` gives no other name."""
        fb = FontBuilder(1000, isTTF=True)
        fb.setupGlyphOrder(list(self.glyphs))
        fb.setupCharacterMap(self.characters)
        fb.setupGlyf(self.glyphs)
        table = fb.font['glyf']
        left = {name: getattr(table[name], 'xMin', 0) or 0 for name in self.glyphs}
        fb.setupHorizontalMetrics({name: (self.widths[name], left[name]) for name in self.glyphs})
        self._name(fb)
        self._measure(fb)
        self._map_everything(fb.font['cmap'])
        if self.features:
            addOpenTypeFeaturesFromString(fb.font, self.features)
        fb.font.flavor = 'woff2'
        fb.font.save(folder / f"{file or self.family.replace(' ', '-').lower()}-{self.weight}.woff2")

    def _name(self, fb):
        """What the font says about itself."""
        style = STYLES[self.weight]
        fb.setupNameTable({
            'copyright': f'Drawn for the Gomoku site {self.source}'.strip(),
            'familyName': self.family, 'styleName': style, 'fullName': f'{self.family} {style}',
            'uniqueFontIdentifier': f'{self.family} {style} 1.0',
            'psName': f"{self.family.replace(' ', '')}-{style}", 'version': 'Version 1.0',
        })

    def _measure(self, fb):
        """The height of its lines, and which weight it has."""
        top, foot = self.lines
        bold = self.weight == 700
        fb.setupHorizontalHeader(ascent=top, descent=foot)
        fb.setupOS2(sTypoAscender=top, sTypoDescender=foot, sTypoLineGap=0, usWinAscent=top, usWinDescent=-foot,
                    usWeightClass=self.weight, fsSelection=0x20 if bold else 0x40, **self.measures)
        fb.setupPost()
        fb.font['head'].macStyle = int(bold)

    def _map_everything(self, cmap):
        """The tests read the map of format 12, which has all characters. A copy, or it is merged with format 4."""
        if any(table.format == 12 for table in cmap.tables):
            return
        full = CmapSubtable.newSubtable(12)
        full.platformID, full.platEncID, full.language, full.cmap = 3, 10, 0, dict(self.characters)
        cmap.tables.append(full)


class DrawnFont(Font):
    """A font of single letters. `larger` is how much the page enlarges it."""

    def __init__(self, family, weight, larger=1, nib=ROUND):
        super().__init__(family, weight, 'after the shapes of the inscriptions', enlarged(larger), sCapHeight=HEIGHT)
        self.nib, self.joins = nib, []
        self.blank('space', 330, 0x20, 0xA0)

    def draw(self, name, strokes, half, side, *codes, reach=None):
        """Adds a letter from strokes `half` a pen wide on each side, with `side` as room on either side of it.
        `reach` is its left and right edge, if parts of it may stand above or below its neighbors."""
        scale = (HEIGHT - 2 * half) / 10
        left, right = reach or edges(strokes)
        place = [side + half - left * scale, half]
        drawn = glyph(line + place for line in outlines(strokes, half, scale, self.nib))
        self.add(name, drawn, round((right - left) * scale + 2 * half + 2 * side), *codes)

    def join(self, names, into):
        """Shows the glyphs `names`, one after another, as `into`."""
        self.joins.append(f"sub {' '.join(names)} by {into};")

    def save(self, folder, file=None):
        if self.joins:
            self.features += f"feature ccmp {{ {' '.join(self.joins)} }} ccmp;"
        super().save(folder, file)
