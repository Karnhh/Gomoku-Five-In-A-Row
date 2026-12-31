"""The strokes of the Maya syllable signs, drawn for this site.

They are freely simplified after the shapes of the ancient signs, so that they can be read at the size of a text.
No drawing or font was traced. Scribes had no sign for some syllables, or none that is known today: those
are marked NEW and put together from parts of the others.

A sign stands in a box 10 wide and 6 high; y 0 is the foot. ../../strokes.py explains the strokes.
"""
import math


def arc(cx, cy, rx, ry, start, end, steps=24):
    """Part of an ellipse, in degrees, counted against the clock from the right."""
    turns = [math.radians(start + (end - start) * i / steps) for i in range(steps + 1)]
    return [(cx + rx * math.cos(t), cy + ry * math.sin(t)) for t in turns]


def oval(cx, cy, rx, ry):
    """A whole ellipse."""
    return arc(cx, cy, rx, ry, 0, 360, 40)


def curl(cx, cy, r, start, turns, ry=None):
    """A spiral that ends in its middle; turns below 0 go with the clock."""
    steps = int(abs(turns) * 28)
    out = []
    for i in range(steps + 1):
        t = math.radians(start) + math.tau * turns * i / steps
        size = 1 - 0.82 * i / steps
        out.append((cx + r * size * math.cos(t), cy + (ry or r) * size * math.sin(t)))
    return out


def box(x0, y0, x1, y1, r):
    """A frame with round corners."""
    return [(x0, y0, r), (x0, y1, r), (x1, y1, r), (x1, y0, r), 'z']


def ring(x, y, r):
    """A circle."""
    return ('o', x, y, r)


def dot(x, y):
    """A point."""
    return ('o', x, y, 0.22)


def line(*points):
    """A stroke through these points."""
    return list(points)


PILLOW = box(0, 0, 10, 6, 2.1)  # the frame of most main signs

SIGNS = {}
# vowels
SIGNS['a'] = [line((10, 1.2), (8.6, 0, 1), (0, 0, 2.6), (0, 6, 2.6), (8, 6, 2.6), (10, 2.6)), line((10, 2.6), (6.4, 1.9), (10, 1.2)), ring(5.4, 4, 0.8), dot(2.4, 3)]  # the head of a turtle
SIGNS['e'] = [oval(5, 3, 5, 3), line((3.6, 1.2), (3.6, 4.8)), line((6.4, 1.2), (6.4, 4.8)), dot(5, 1.6), dot(5, 3), dot(5, 4.4)]
SIGNS['i'] = [curl(3, 3.1, 2.9, 0, 1.15), line((5.9, 3.1), (5.9, 0, 1.4), (10, 0, 1.4), (10, 2.4)), dot(7.6, 5.2), dot(8.8, 4.2), dot(6.4, 5.8)]
SIGNS['o'] = [oval(5, 3, 5, 3), oval(5, 3, 2.2, 1.1), dot(5, 5), dot(5, 1), dot(1.7, 3), dot(8.3, 3)]
SIGNS['u'] = [line((0, 0.8), (0, 5.4, 1.6), (10, 5.4, 1.6), (10, 0.8)), ring(0.9, 0.9, 0.9), ring(9.1, 0.9, 0.9), dot(3.6, 2.7), dot(5, 2.7), dot(6.4, 2.7)]
# b
SIGNS['ba'] = [PILLOW, ring(5, 4.1, 0.95), dot(5, 4.1), line((3.2, 0), (3.2, 1.9)), line((4.4, 0), (4.4, 1.9)), line((5.6, 0), (5.6, 1.9)), line((6.8, 0), (6.8, 1.9))]
SIGNS['be'] = [box(2.6, 0, 7.4, 3.7, 1.8), ring(2.3, 4.9, 0.42), ring(4.1, 5.5, 0.42), ring(5.9, 5.5, 0.42), ring(7.7, 4.9, 0.42)]  # a footprint
SIGNS['bi'] = [PILLOW, ring(5, 3, 0.62), ring(2.3, 1.6, 0.62), ring(2.3, 4.4, 0.62), ring(7.7, 1.6, 0.62), ring(7.7, 4.4, 0.62)]
SIGNS['bo'] = [PILLOW, arc(5, 6, 2.6, 3.4, 180, 360), dot(5, 4.4), dot(1.8, 2), dot(3.4, 1.1), dot(6.6, 1.1), dot(8.2, 2)]
SIGNS['bu'] = [box(0, 1, 10, 5, 2), ring(2.2, 3, 0.8), ring(5, 3, 0.8), ring(7.8, 3, 0.8)]
# ch
SIGNS['cha'] = [PILLOW, line((3, 0), (3, 2.4)), line((5, 0), (5, 2.4)), line((7, 0), (7, 2.4)), arc(5, 6, 2.8, 2, 180, 360)]
SIGNS['che'] = [ring(2.5, 3, 2.5), ring(7.5, 3, 2.5), ring(2.5, 3, 0.7), ring(7.5, 3, 0.7)]
SIGNS['chi'] = [ring(2.6, 2.4, 1.5), line((2.6, 5.4), (7.4, 6, 1), (10, 4.4)), line((0, 2.4), (0, 5.4, 2.4), (2.6, 5.4)), line((4.6, 3.6), (10, 2.8)), line((4.4, 1.6), (9.4, 1.2)), line((0, 2.4), (0, 0, 2.2), (5, 0, 1), (8.6, 0))]  # a hand
SIGNS['cho'] = [line((0, 6), (0, 0, 2), (10, 0, 1.2), (10, 2, 1), (3.4, 2, 1), (2.8, 6), 'z'), line((4.8, 2), (4.8, 3.5)), line((6.4, 2), (6.4, 3.5)), line((8, 2), (8, 3.5))]  # a jaw
SIGNS['chu'] = [PILLOW, line((2.6, 0), (5, 6)), line((5, 0), (7.4, 6)), dot(2, 4.2), dot(8, 1.8)]
# ch'
SIGNS["ch'a"] = [arc(1.6, 0, 1.6, 4.8, 0, 180), arc(5, 0, 1.6, 6, 0, 180), arc(8.4, 0, 1.6, 4.8, 0, 180), line((0, 0), (10, 0)), dot(5, 2)]
SIGNS["ch'e"] = [PILLOW, box(2.4, 1.6, 7.6, 4.4, 1.2), dot(5, 3)]  # NEW
SIGNS["ch'i"] = [PILLOW, ring(2.8, 2.2, 0.9), line((4.6, 3), (8, 4.4)), line((4.2, 3.8), (6, 5.2)), line((4.6, 1.8), (8.2, 2))]  # NEW
SIGNS["ch'o"] = [ring(5, 4.3, 1.7), ring(2, 1.7, 1.7), ring(8, 1.7, 1.7)]
SIGNS["ch'u"] = [ring(5, 3, 3), ring(5, 3, 1), dot(0.8, 3), dot(9.2, 3)]  # NEW
# j
SIGNS['ja'] = [line(*arc(5, 5.4, 5, 5.4, 180, 360), *arc(5, 5.4, 2.6, 3, 360, 180), 'z'), dot(4.3, 4.8), dot(5.7, 4.8)]  # the moon
SIGNS['je'] = [line((0, 2.4), (10, 2.4)), line((1.6, 2.4), (3.2, 6)), line((4.2, 2.4), (5.8, 6)), line((6.8, 2.4), (8.4, 6)), arc(5, 2.4, 3.2, 2.4, 180, 360)]  # NEW
SIGNS['ji'] = [arc(1.7, 1.8, 1.7, 3, 0, 180), arc(5, 1.8, 1.6, 3, 0, 180), arc(8.3, 1.8, 1.7, 3, 0, 180), line((0, 1.8), (10, 1.8)), dot(1.7, 0.5), dot(5, 0.5), dot(8.3, 0.5)]
SIGNS['jo'] = [PILLOW, line((3.7, 0), (3.7, 6)), line((6.3, 0), (6.3, 6)), dot(5, 1.4), dot(5, 3), dot(5, 4.6)]  # NEW
SIGNS['ju'] = [PILLOW, ring(3.2, 3.8, 1), dot(3.2, 3.8), line((10, 2), (6, 2, 1), (5, 0)), dot(8, 4)]  # the head of an iguana
# k
SIGNS['ka'] = [line((0, 0.6), (0, 5.6, 1.6), (10, 5.6, 1.6), (10, 0.6)), line((2, 5.6), (2, 1.6)), line((4, 5.6), (4, 1.6)), line((6, 5.6), (6, 1.6)), line((8, 5.6), (8, 1.6))]  # a fin
SIGNS['ke'] = [ring(5, 0.9, 0.9), line((5, 1.8), (5, 3)), line((0.6, 6), (1.4, 3, 1.6), (8.6, 3, 1.6), (9.4, 6)), line((3.4, 3), (3.8, 6)), line((6.6, 3), (6.2, 6))]  # antlers
SIGNS['ki'] = [arc(5, 0, 1.6, 1.6, 0, 180), line((3.6, 0.9), (0.4, 3.6)), line((4.2, 1.5), (2.4, 5.4)), line((5, 1.7), (5, 6)), line((5.8, 1.5), (7.6, 5.4)), line((6.4, 0.9), (9.6, 3.6))]  # plumes
SIGNS['ko'] = [line((2, 2.2), (8, 2.2)), line((2, 3.8), (8, 3.8)), ring(1.3, 1.5, 1.2), ring(1.3, 4.5, 1.2), ring(8.7, 1.5, 1.2), ring(8.7, 4.5, 1.2)]  # a bone
SIGNS['ku'] = [PILLOW, ring(6, 4.5, 0.62), ring(7.6, 4.5, 0.62), ring(6.8, 3.2, 0.62), arc(3.4, 0, 2, 2.4, 0, 180), dot(3.4, 1)]  # a stone
# k'
SIGNS["k'a"] = [box(0, 0, 10, 4.2, 1.7), line((2.6, 0.8), (2.6, 4.2)), line((5, 0.8), (5, 4.2)), line((7.4, 0.8), (7.4, 4.2)), line((1.4, 4.2), (1.4, 6, 1.2), (7, 6, 1.2), (7, 4.2))]  # a fist
SIGNS["k'e"] = [PILLOW, ring(5, 3, 1.9), line((3.7, 3), (6.3, 3)), line((5, 1.7), (5, 4.3))]  # NEW
SIGNS["k'i"] = [line((0, 5.8), (10, 5.8)), line((0.3, 5.8), (0.3, 0, 1.4), (3, 0, 1.4), (3, 5.8)), line((3, 1.6), (3, 0.6, 1.2), (5.6, 0.6, 1.2), (5.6, 5.8)), line((5.6, 2.2), (5.6, 1.4, 1), (8, 1.4, 1), (8, 5.8))]  # a wing
SIGNS["k'o"] = [ring(2.3, 3, 2.3), line((4, 4.9), (10, 5.2)), line((4.6, 3), (10, 3)), line((4, 1.1), (10, 0.8)), dot(2.3, 3)]
SIGNS["k'u"] = [PILLOW, line((1, 0.6), (9, 5.4)), line((1, 5.4), (9, 0.6)), ring(5, 5, 0.3), ring(5, 1, 0.3), ring(1.8, 3, 0.3), ring(8.2, 3, 0.3)]  # a nest
# l
SIGNS['la'] = [PILLOW, ring(5, 4.4, 0.75), ring(2.8, 2, 0.6), ring(7.2, 2, 0.6), line((5, 0), (5, 2.6))]  # a face upside down
SIGNS['le'] = [curl(2.9, 3, 2.9, 0, -1.1), line((5.8, 3), (5.8, 6, 1.2), (10, 6, 1.6), (10, 3.6)), dot(7.8, 3.8), dot(7.8, 2.2), dot(7.8, 0.6)]
SIGNS['li'] = [oval(5, 3, 5, 3), arc(5, 5, 3.6, 3.2, 200, 340), arc(5, 5, 1.8, 1.4, 200, 340)]  # a mirror
SIGNS['lo'] = [PILLOW, ring(5, 3, 1.4), line((1.4, 3), (3, 3)), line((7, 3), (8.6, 3)), line((5, 5), (5, 6)), line((5, 0), (5, 1))]
SIGNS['lu'] = [PILLOW, line((5, 0), (5, 6)), line((2.6, 4.8), (5, 3.2), (7.4, 4.8)), line((2.6, 2.8), (5, 1.2), (7.4, 2.8))]
# m
SIGNS['ma'] = [ring(5, 3, 1.2), curl(1.9, 3, 1.9, 0, 0.95, 2.6), curl(8.1, 3, 1.9, 180, -0.95, 2.6)]
SIGNS['me'] = [PILLOW, curl(5, 3, 3, 180, -1.5, 2)]  # NEW
SIGNS['mi'] = [ring(1.9, 2.2, 1.9), ring(8.1, 2.2, 1.9), arc(5, 3.2, 2.2, 2.8, 10, 170), dot(1.9, 2.2), dot(8.1, 2.2), dot(5, 4.2), line((3.8, 2), (6.2, 2))]  # a flower
SIGNS['mo'] = [PILLOW, ring(5, 3, 1), dot(5, 3), arc(0, 0, 2.6, 2.2, 0, 90), arc(10, 0, 2.6, 2.2, 90, 180), arc(10, 6, 2.6, 2.2, 180, 270), arc(0, 6, 2.6, 2.2, 270, 360)]
SIGNS['mu'] = [line((1.6, 6), (0, 6, 1.2), (0, 0, 2.6), (10, 0, 2.6), (10, 6, 1.2), (8.4, 6)), ring(5, 3.4, 1.5), dot(5, 3.4)]
# n
SIGNS['na'] = [line((0, 0), (0, 5.4, 1.8), (4.2, 5.4, 1.8), (4.2, 0)), line((5.8, 0), (5.8, 5.4, 1.8), (10, 5.4, 1.8), (10, 0)), dot(2.1, 2.6), dot(7.9, 2.6)]
SIGNS['ne'] = [line((0, 0.6), (4, 0.6, 2), (4, 5.4, 2), (8, 5.4, 2), (10, 3)), line((5.4, 4.2), (7, 2.6)), line((6.8, 4.4), (8.4, 2.8)), dot(1.4, 2.6)]  # NEW, a tail
SIGNS['ni'] = [line((0, 5.8), (7, 5.8, 3), (10, 0)), line((0, 5.8), (0, 2.6), (4.6, 2.6, 2), (6.6, 0), (10, 0)), line((1.8, 2.8), (1.8, 5.6)), line((3.6, 2.8), (3.6, 5.6))]  # a tail
SIGNS['no'] = [ring(1.4, 1.4, 1.4), ring(5, 1.4, 1.4), ring(8.6, 1.4, 1.4), arc(5, 3, 5, 3, 5, 175)]
SIGNS['nu'] = [oval(2, 3, 2, 1.9), oval(8, 3, 2, 1.9), box(4, 1.4, 6, 4.6, 0.8), line((4.4, 1.4), (3.4, 0)), line((5.6, 1.4), (6.6, 0))]  # a knot
# p
SIGNS['pa'] = [PILLOW, line((0, 3), (3, 6)), line((0.7, 0.7), (6, 6)), line((3, 0), (9, 6)), line((6, 0), (10, 4)), line((0, 3), (3, 0)), line((0.7, 5.3), (6, 0)), line((3, 6), (9, 0)), line((6, 6), (10, 2))]  # a mat
SIGNS['pe'] = [PILLOW, line((0, 2.8), (10, 2.8)), line((2, 0), (4, 2.8)), line((4, 0), (6, 2.8)), line((6, 0), (8, 2.8)), ring(5, 4.4, 0.6)]
SIGNS['pi'] = [box(1.6, 0, 8.4, 6, 1.4), line((1.6, 2), (8.4, 2)), line((1.6, 4), (8.4, 4)), dot(5, 3), dot(3.4, 3), dot(6.6, 3)]  # a bundle
SIGNS['po'] = [line((0, 1), (2.5, 5, 0.6), (5, 1, 0.6), (7.5, 5, 0.6), (10, 1)), line((0, 5), (2.5, 1, 0.6), (5, 5, 0.6), (7.5, 1, 0.6), (10, 5))]  # plaiting
SIGNS['pu'] = [line((1.6, 0), (1.6, 2.6)), oval(1.6, 4, 1.1, 1.4), line((5, 0), (5, 3)), oval(5, 4.5, 1.1, 1.5), line((8.4, 0), (8.4, 2.6)), oval(8.4, 4, 1.1, 1.4), line((0, 0), (10, 0))]  # reeds
# s
SIGNS['sa'] = [PILLOW, line((0, 3.2), (10, 3.2)), arc(3, 6, 1.4, 1.6, 180, 360), arc(7, 6, 1.4, 1.6, 180, 360), dot(3, 1.5), dot(5, 1.5), dot(7, 1.5)]
SIGNS['se'] = [PILLOW, line((2, 4.4), (8, 4.4)), line((2, 3), (6.2, 3)), line((2, 1.6), (8, 1.6)), ring(7.6, 3, 0.4)]  # NEW
SIGNS['si'] = [arc(2.4, 2.4, 2.4, 2.4, 0, 180), arc(7.6, 2.4, 2.4, 2.4, 0, 180), line((0, 2.4), (0, 0, 1), (1.8, 0)), line((10, 2.4), (10, 0, 1), (8.2, 0)), line((4.9, 2.4), (4.9, 0)), dot(3.4, 5.6), dot(5, 5.6), dot(6.6, 5.6)]
SIGNS['so'] = [arc(5, 0, 5, 6, 0, 180), arc(5, 0, 3.2, 3.9, 0, 180), arc(5, 0, 1.5, 1.8, 0, 180), line((0, 0), (10, 0))]  # NEW, a shell
SIGNS['su'] = [curl(5, 3.4, 4.4, 270, 1.6, 2.6), dot(0.6, 0.4), dot(2.4, 0.2), dot(7.6, 0.2), dot(9.4, 0.4)]
# t
SIGNS['ta'] = [PILLOW, line((4.3, 0), (4.3, 6)), line((5.7, 0), (5.7, 6)), ring(2.1, 3, 0.7), ring(7.9, 3, 0.7)]
SIGNS['te'] = [box(0, 0.8, 10, 5.2, 2.2), line((3.6, 0.8), (3.6, 5.2)), line((5, 0.8), (5, 5.2)), line((6.4, 0.8), (6.4, 5.2)), dot(1.9, 3), dot(8.1, 3)]  # wood
SIGNS['ti'] = [box(3.2, 0, 6.8, 2.2, 0.5), line((3.6, 2.2), (0.8, 3.8, 1.6), (2.8, 6)), line((5, 2.2), (5, 6)), line((6.4, 2.2), (9.2, 3.8, 1.6), (7.2, 6)), dot(3.3, 4), dot(6.7, 4)]  # a torch
SIGNS['to'] = [line((5, 0), (5, 3.4)), curl(2.5, 3.6, 2.5, 0, 1.2, 2.4), curl(7.5, 3.6, 2.5, 180, -1.2, 2.4), line((3, 0), (7, 0))]  # smoke
SIGNS['tu'] = [line((0, 5.8), (10, 5.8)), line((0.2, 5.8), (0.2, 1, 1.5), (3.2, 1, 1.5), (3.2, 5.8)), line((3.5, 5.8), (3.5, 1, 1.5), (6.5, 1, 1.5), (6.5, 5.8)), line((6.8, 5.8), (6.8, 1, 1.5), (9.8, 1, 1.5), (9.8, 5.8)), dot(1.7, 2.8), dot(5, 2.8), dot(8.3, 2.8)]
# t'
SIGNS["t'a"] = [PILLOW, line((3.4, 6), (6, 3.6), (4, 2.6), (6.6, 0)), dot(2, 3), dot(8, 3)]
SIGNS["t'e"] = [box(0, 0.8, 10, 5.2, 2.2), line((0, 3), (10, 3)), dot(3, 4.1), dot(7, 4.1), dot(5, 1.9)]  # NEW
SIGNS["t'i"] = [oval(5, 3, 5, 3), line((2.4, 0.6), (2.4, 5.4)), line((7.6, 0.6), (7.6, 5.4)), ring(5, 3, 1)]  # NEW
SIGNS["t'o"] = [PILLOW, arc(5, 3.4, 2.6, 1.8, 0, 180), line((2.4, 3.4), (7.6, 3.4)), dot(3.2, 2.2), dot(5, 2.2), dot(6.8, 2.2), dot(5, 1)]  # NEW, drops
SIGNS["t'u"] = [line((0, 5.8), (10, 5.8)), line((1.4, 5.8), (1.4, 0, 2.4), (8.6, 0, 2.4), (8.6, 5.8)), ring(5, 3, 1)]  # NEW
# ts
SIGNS['tsa'] = [PILLOW, line((5, 0.8), (5, 5.2)), line((2, 3), (8, 3)), ring(3.2, 4.5, 0.35), ring(6.8, 4.5, 0.35), ring(3.2, 1.5, 0.35), ring(6.8, 1.5, 0.35)]  # NEW, a star
SIGNS['tse'] = [PILLOW, arc(5, 3, 3.2, 1.7, 20, 340), dot(5, 3), dot(6.6, 3)]  # NEW
SIGNS['tsi'] = [PILLOW, *(dot(x, y) for x, y in [(2, 1.6), (2, 4.4), (3.5, 3), (5, 1.6), (5, 4.4), (6.5, 3), (8, 1.6), (8, 4.4)])]
SIGNS['tso'] = [line((0, 3), (7.8, 3)), ring(8.9, 3, 1.1), *(line((x, 1), (x, 5)) for x in (1.2, 3, 4.8, 6.6))]  # NEW, a centipede
SIGNS['tsu'] = [curl(3, 3, 3, 90, 1.1), line((6.6, 0.4), (6.6, 5.6)), line((8.2, 0.4), (8.2, 5.6)), line((9.8, 0.4), (9.8, 5.6))]  # ribs
# ts'
SIGNS["ts'a"] = [line((0, 3.8), (0, 0, 3), (10, 0, 3), (10, 3.8), 'z'), ring(3, 5.3, 0.45), ring(5, 5.3, 0.45), ring(7, 5.3, 0.45)]  # a bowl
SIGNS["ts'e"] = [line((0, 3.8), (0, 0, 3), (10, 0, 3), (10, 3.8), 'z'), line((2.6, 3.8), (4, 6)), line((7.4, 3.8), (6, 6)), dot(5, 1.8)]  # NEW
SIGNS["ts'i"] = [arc(1.7, 3, 1.7, 3, 0, 180), arc(5, 3, 1.6, 3, 0, 180), arc(8.3, 3, 1.7, 3, 0, 180), line((0, 3), (10, 3)), line((1.7, 3), (1.7, 0)), line((5, 3), (5, 0)), line((8.3, 3), (8.3, 0))]
SIGNS["ts'o"] = [ring(5, 3, 1.6), *(ring(5 + 4 * math.cos(t), 3 + 2.4 * math.sin(t), 0.45) for t in (math.tau * i / 8 for i in range(8)))]  # NEW
SIGNS["ts'u"] = [oval(5, 3, 5, 3), arc(5, 3, 3, 1.6, 90, 360), dot(5, 3)]  # NEW
# w
SIGNS['wa'] = [oval(5, 3, 1.7, 2.8), line((3.4, 3), (6.6, 3)), line((5, 0.3), (5, 5.7)), arc(3.4, 3, 3.4, 3, 110, 250), arc(6.6, 3, 3.4, 3, 290, 430)]
SIGNS['we'] = [PILLOW, arc(3, 3, 1.4, 1.6, 0, 180), arc(7, 3, 1.4, 1.6, 0, 180), line((3, 1.4), (7, 1.4))]  # NEW
SIGNS['wi'] = [line((0, 6), (10, 6)), line((5, 6), (5, 3.4)), line((5, 3.4), (2.6, 2.4, 1), (3.4, 0)), line((5, 3.4), (7.4, 2.4, 1), (6.6, 0)), line((2.4, 6), (0.6, 3, 1), (1, 1)), line((7.6, 6), (9.4, 3, 1), (9, 1))]  # roots
SIGNS['wo'] = [arc(5, 0, 5, 5.8, 0, 180), line((0, 0), (10, 0)), ring(3.2, 2, 0.8), ring(6.8, 2, 0.8), line((4.2, 4.4), (5.8, 4.4))]  # a toad
SIGNS['wu'] = [arc(5, 6, 5, 5.8, 180, 360), line((0, 6), (10, 6)), ring(5, 3.6, 1.1)]  # NEW
# x
SIGNS['xa'] = [PILLOW, line((0.4, 1.4), (6.8, 6)), line((3.2, 0), (9.6, 4.6)), dot(2.2, 4.6), dot(7.8, 1.4), dot(5, 3)]
SIGNS['xe'] = [PILLOW, line((2, 1.2), (2, 4.8)), line((8, 1.2), (8, 4.8)), line((3.8, 1.4), (6.2, 4.6)), line((3.8, 4.6), (6.2, 1.4))]  # NEW
SIGNS['xi'] = [line((10, 2.2), (10, 6, 2.4), (0, 6, 2.6), (0, 0, 2.2), (5, 0)), ring(3.8, 3.6, 1.2), line((10, 2.2), (7.4, 2.2), (6.8, 3.4)), line((5, 0), (5, 1.6), (9, 1.6), (9, 0), 'z'), line((6.4, 0), (6.4, 1.6)), line((7.7, 0), (7.7, 1.6))]  # a skull
SIGNS['xo'] = [ring(5, 3, 0.9), *(oval(5 + 3.2 * math.cos(t), 3 + 2 * math.sin(t), 1.5, 0.95) for t in (math.tau * i / 6 for i in range(6)))]  # NEW, a flower
SIGNS['xu'] = [oval(1.8, 3, 1.8, 1.4), oval(5, 3, 1.4, 1), oval(8.2, 3, 1.8, 1.4), line((4.2, 2.2), (2.8, 0)), line((5, 2), (5, 0)), line((5.8, 2.2), (7.2, 0)), line((4.2, 3.8), (2.8, 6)), line((5.8, 3.8), (7.2, 6))]  # an ant
# y
SIGNS['ya'] = [arc(1.7, 6, 1.7, 3.4, 180, 360), arc(5, 6, 1.6, 3.4, 180, 360), arc(8.3, 6, 1.7, 3.4, 180, 360), line((0, 6), (10, 6)), ring(1.7, 1, 0.7), ring(5, 1, 0.7), ring(8.3, 1, 0.7)]
SIGNS['ye'] = [line((0, 0), (0, 4.6, 1.6), (4.6, 4.6), (4.6, 0, 1.4), 'z'), line((4.6, 4.6), (9, 4.6, 0.8), (9, 3.2, 0.8), (4.6, 3.2)), line((4.6, 1.6), (7, 1.6)), ring(7.4, 0.6, 0.55), dot(2.2, 2.4)]  # a hand that gives
SIGNS['yi'] = [line((0, 0.4), (5, 0.4, 2), (7, 3, 2)), curl(4.6, 4, 2.4, 0, 1.1, 2), dot(9, 0.8), dot(9.4, 2.4), dot(9, 4)]
SIGNS['yo'] = [line((0, 3), (3.4, 6, 2.4), (10, 3), (3.4, 0, 2.4), 'z'), line((1.8, 3), (10, 3)), dot(4, 4.4), dot(4, 1.6), dot(6.2, 3.9), dot(6.2, 2.1)]  # a leaf
SIGNS['yu'] = [line((0, 5.4), (0, 1.6, 1.6), (10, 1.6, 1.6), (10, 5.4)), ring(5, 3.9, 1.6), ring(0.9, 5, 0.9), ring(9.1, 5, 0.9), dot(5, 0.3), dot(3, 0.3), dot(7, 0.3)]
