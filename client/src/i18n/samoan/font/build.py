"""Builds the font of the Samoan glottal stop ʻ (U+02BB) in two weights, from the outlines below.

    pip install fonttools brotli numpy contourpy
    python3 build.py

The site's font has the sign, but as wide as an m: "taʻaloga" would look like two words.
"""
import sys
from pathlib import Path

from fontTools.pens.ttGlyphPen import TTGlyphPen

sys.path.append(str(Path(__file__).parents[2]))
from drawn_font import Font  # noqa: E402

STOP = 0x02BB
# weight: width, start, and the curves from there around the sign: a drop with its tail up to the right
WEIGHTS = {
    400: (256, (168, 742), [((66, 650), (66, 550)), ((66, 490), (126, 490)), ((186, 490), (186, 549)),
                            ((186, 600), (138, 606)), ((152, 672), (222, 742))]),
    700: (290, (178, 742), [((54, 640), (54, 524)), ((54, 440), (140, 440)), ((226, 440), (226, 522)),
                            ((226, 592), (164, 602)), ((184, 668), (268, 742))]),
}


def build(weight, width, start, sides):
    """One weight of the font."""
    pen = TTGlyphPen(None)
    pen.moveTo(start)
    for side in sides:
        pen.qCurveTo(*side)
    pen.closePath()
    font = Font('Samoan Glottal Stop', weight)
    font.add('uni02BB', pen.glyph(), width, STOP)
    font.save(Path(__file__).parent.parent, 'glottal-stop')


if __name__ == '__main__':
    for weight, shape in WEIGHTS.items():
        build(weight, *shape)
