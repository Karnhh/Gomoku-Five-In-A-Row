"""Gets the fonts of fonts.json from their authors and keeps the letters this site shows.

    pip install fonttools brotli uharfbuzz
    python3 client/src/i18n/open-fonts/fetch.py [family ...]

They are under the SIL Open Font License, which lets anyone change and share a font under the same license, but not
under its reserved name. So the smaller files get the name of the family in our stylesheets.
"""
import io
import json
import sys
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

from fontTools.subset import Options, Subsetter, parse_unicodes
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from joined import joined

HERE = Path(__file__).parent


def fetch(url: str) -> bytes:
    """The file at an address."""
    with urllib.request.urlopen(url) as answer:
        return answer.read()


def opened(folder: str, file: str) -> TTFont:
    """A font, one cut of a variable font ("Name[wght].ttf, wght 700") or one in an archive ("all.zip!Name.ttf")."""
    name, *axes = file.split(', ')
    archive, _, member = name.partition('!')
    data = fetch(f'{folder}/{urllib.parse.quote(archive)}')
    if member:
        data = zipfile.ZipFile(io.BytesIO(data)).read(member)
    font = TTFont(io.BytesIO(data), recalcTimestamp=False)
    cut = {axis: float(value) for axis, value in (a.split() for a in axes)}
    return instantiateVariableFont(font, cut) if cut else font


def lowered(font: TTFont, by: float) -> TTFont:
    """Moves the letters down by a part of their size. Tibetan hangs from a line; ours has to stand beside Latin."""
    for glyph in font['glyf'].glyphs.values():
        glyph.expand(font['glyf'])
        if glyph.numberOfContours > 0:  # the others are made of these
            glyph.coordinates.translate((0, -round(by * font['head'].unitsPerEm)))
    for name in font.getGlyphOrder():
        font['glyf'][name].recalcBounds(font['glyf'])
    return font


def attached(font: TTFont) -> TTFont:
    """Takes away the room that the font gives a sign besides that of its letter: it left a gap as wide as a space."""
    rules = font['GPOS'].table
    signs = font['GDEF'].table.GlyphClassDef.classDefs
    features = [record.Feature for record in rules.FeatureList.FeatureRecord if record.FeatureTag == 'dist']
    spacing = {index for feature in features for index in feature.LookupListIndex}
    for index in spacing:
        for rule in rules.LookupList.Lookup[index].SubTable:
            rule = getattr(rule, 'ExtSubTable', rule)
            if rule.LookupType == 1 and rule.Format == 1 and all(signs.get(name) == 3 for name in rule.Coverage.glyphs):
                rule.Value.XAdvance = 0
    return font


def smaller(font: TTFont, keep: str, family: str) -> TTFont:
    """Keeps the characters in `keep`, ranges as in CSS, and names the font after the family."""
    options = Options()
    options.flavor = 'woff2'
    options.layout_features = ['*']
    options.name_IDs = [0, 13, 14]  # the copyright and the license
    options.hinting = False
    options.notdef_outline = True
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=parse_unicodes(keep.replace(' ', '')))
    subsetter.subset(font)
    for name_id in (1, 4, 6):
        font['name'].setName(f'Gomoku {family}'.replace(' ', '-' if name_id == 6 else ' '), name_id, 3, 1, 0x409)
    font['name'].setName('Regular', 2, 3, 1, 0x409)
    font.flavor = 'woff2'
    return font


def build(entry: dict) -> None:
    """Writes the fonts of one family and their license."""
    license_text = fetch(f"{entry['source']}/{entry.get('license', 'OFL.txt')}")
    if b'SIL OPEN FONT LICENSE' not in license_text.upper():
        raise SystemExit(f"{entry['name']} is not under the Open Font License")
    (HERE / f"{entry['name'].replace(' ', '-')}.LICENSE.txt").write_bytes(license_text.strip() + b'\n')
    for target, file in entry['files'].items():
        font = lowered(opened(entry['source'], file), entry.get('lower', 0))
        if 'joined' in entry:
            font = joined(font, fetch(f"{entry['source']}/{file}"), **entry['joined'])
        if entry.get('attached'):
            font = attached(font)
        smaller(font, entry['keep'], entry['family']).save(HERE / target)
        print(target, (HERE / target).stat().st_size, 'bytes')


if __name__ == '__main__':
    wanted = sys.argv[1:]
    for entry in json.loads((HERE / 'fonts.json').read_text()):
        if not wanted or entry['family'] in wanted:
            build(entry)
