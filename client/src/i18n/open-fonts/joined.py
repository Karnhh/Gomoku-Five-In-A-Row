"""One glyph for each word of a shorthand, for fonts whose rules to join letters are too much for browsers.

Noto Sans Duployan joins the signs of a word with thousands of rules. Chrome gives up on them and leaves the signs
apart, and Safari needs seconds for a long page. So HarfBuzz follows the rules here, once, for the words the site
shows, and the small font only swaps the letters of a word for the finished stroke.
"""
import sys
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.boundsPen import ControlBoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

sys.path.append(str(Path(__file__).parents[1]))
from shown import shown  # noqa: E402


def placed(low: float, high: float, size: float, room: tuple[float, float]) -> tuple[float, float]:
    """How much to scale a stroke and to move it up, so that it does not run into the lines above and below."""
    size = min(size, (room[1] - room[0]) / max(high - low, 1))
    up = max(0, room[0] - low * size)
    return size, up or min(0, room[1] - high * size)


def stroke_of(word: str, shaper, font: TTFont) -> tuple[DecomposingRecordingPen, float]:
    """The signs of a word in their places, as HarfBuzz puts them, and how wide they are together."""
    import uharfbuzz as hb  # pip install uharfbuzz

    glyphs, order = font.getGlyphSet(), font.getGlyphOrder()
    buffer = hb.Buffer()
    buffer.add_str(word)
    buffer.guess_segment_properties()
    buffer.flags |= hb.BufferFlags.DO_NOT_INSERT_DOTTED_CIRCLE
    hb.shape(shaper, buffer)
    whole, x = DecomposingRecordingPen(glyphs), 0
    for info, at in zip(buffer.glyph_infos, buffer.glyph_positions):
        sign = DecomposingRecordingPen(glyphs)
        glyphs[order[info.codepoint]].draw(sign)
        sign.replay(TransformPen(whole, (1, 0, 0, 1, x + at.x_offset, at.y_offset)))
        x += at.x_advance
    return whole, x


def fitted(whole: DecomposingRecordingPen, width: float, size: float, room: tuple[float, float]):
    """The glyph of a stroke in its room, and its width."""
    bounds = ControlBoundsPen(None)
    whole.replay(bounds)
    scale, up = placed(bounds.bounds[1], bounds.bounds[3], size, room)
    pen = TTGlyphPen(None)
    whole.replay(TransformPen(pen, (scale, 0, 0, scale, 0, up)))
    return pen.glyph(), round(width * scale)


def joined(font: TTFont, data: bytes, lang: str, letters: str, size: float, room: tuple[float, float]) -> TTFont:
    """`size` is that of the strokes; `room` is how far they may reach below and above the line."""
    import uharfbuzz as hb

    shaper = hb.Font(hb.Face(data))
    words = shown(lang, f'[{letters}]+')
    Path(__file__).with_name(f'{lang}.words.txt').write_text('\n'.join(words) + '\n')  # for the tests
    strokes = {word: fitted(*stroke_of(word, shaper, font), size, room) for word in words}
    for table in ('GSUB', 'GPOS', 'GDEF'):
        del font[table]
    cmap, rules = font.getBestCmap(), []
    for i, (word, (glyph, width)) in enumerate(strokes.items()):
        name = cmap[ord(word)] if len(word) == 1 else f'word{i}'
        if len(word) > 1:
            rules.append((len(word), f"sub {' '.join(cmap[ord(sign)] for sign in word)} by {name};"))
            font.setGlyphOrder([*font.getGlyphOrder(), name])
        font['glyf'][name] = glyph
        font['hmtx'][name] = (width, glyph.xMin if hasattr(glyph, 'xMin') else 0)
    longest_first = '\n'.join(rule for _, rule in sorted(rules, reverse=True))
    scripts = 'languagesystem DFLT dflt; languagesystem dupl dflt;'
    # the feature of the original: it works beyond a syllable, and spaced letters do not turn it off
    addOpenTypeFeaturesFromString(font, f'{scripts} feature rclt {{ {longest_first} }} rclt;')
    return font
