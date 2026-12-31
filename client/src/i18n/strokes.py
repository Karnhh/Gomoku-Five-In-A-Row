"""Turns the strokes of a letter into the outlines of a font, for the fonts drawn for this site.

A stroke is a list of points (x, y) or (x, y, r), where r rounds the corner; 'z' at the end closes it; a
tuple ('o', x, y, r) is a ring.
"""
import math

import contourpy
import numpy as np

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


def smooth(points):
    """A curve through the points (Catmull-Rom); None ends it at a corner, from which a new one starts."""
    line, part = [], []
    for point in [*points, None]:
        if point:
            part.append(point)
            continue
        p = np.array([part[0], *part, part[-1]], float)
        for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
            for t in np.linspace(0, 1, 12, endpoint=False):
                at = 2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3
                line.append(tuple(at / 2))
        line.append(part[-1])
        part = part[-1:]
    return line


def curved(strokes):
    """All strokes of a letter as curves; its rings stay."""
    return [stroke if isinstance(stroke, tuple) else smooth(stroke) for stroke in strokes]


def moved(strokes, x, y, size=1):
    """The strokes in another place, and larger or smaller."""
    return [
        ('o', stroke[1] * size + x, stroke[2] * size + y, stroke[3] * size) if isinstance(stroke, tuple)
        else [point and (point[0] * size + x, point[1] * size + y) for point in stroke]
        for stroke in strokes
    ]


def polylines(strokes, least_ring):
    """Every stroke as a line of points; no ring is smaller than `least_ring`."""
    for stroke in strokes:
        if isinstance(stroke, tuple):
            _, x, y, r = stroke
            if r > 0.5:
                r = max(r, least_ring)  # a bold ring keeps its hole
            a = np.linspace(0, 2 * math.pi, 49)
            yield np.c_[x + r * np.cos(a), y + r * np.sin(a)]
        else:
            yield flatten(stroke)


def broad(angle, thin):
    """The edge of a broad pen, held at `angle`: a circle pressed to `thin` of its size across the edge."""
    a = math.radians(angle)
    turn = np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]])
    return turn.T @ np.diag([1, thin]) @ turn


ROUND = np.eye(2)


def outlines(strokes, half, scale, nib=ROUND):
    """The edge of all strokes together: every point at `half` a stroke's width from the nearest one."""
    pieces = []
    for line in polylines(strokes, (half + 17) / scale):
        line = line * scale @ np.linalg.inv(nib)  # where the pen is round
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
    return [line @ nib for line in lines if len(line) > 8]


# ---- from fine polylines to a few curves (Schneider's method) ----

def curves(line, tolerance=1.1):
    """A closed line of many points as the few cubic curves that stay within `tolerance` of it."""
    line = line[:-1] if np.allclose(line[0], line[-1]) else line
    along = np.r_[0, np.cumsum(np.hypot(*(np.roll(line, -1, 0) - line).T))]
    count = max(24, int(along[-1] / 4))
    ring = np.vstack([line, line[:1]])
    at = np.linspace(0, along[-1], count, endpoint=False)
    p = np.c_[np.interp(at, along, ring[:, 0]), np.interp(at, along, ring[:, 1])]
    into, out_of = p - np.roll(p, 2, 0), np.roll(p, -2, 0) - p
    turn = np.abs(np.arctan2(into[:, 0] * out_of[:, 1] - into[:, 1] * out_of[:, 0], (into * out_of).sum(1)))
    corners = [i for i in range(count) if turn[i] > 0.75 and turn[i] == max(turn[(i + j) % count] for j in range(-3, 4))]
    is_smooth = not corners
    if is_smooth:  # start on a straight part
        corners = [int(np.argmin(turn + np.roll(turn, 3) + np.roll(turn, -3)))]
    found = []
    for a, b in zip(corners, corners[1:] + [corners[0] + count]):
        part = p[[i % count for i in range(a, b + 1)]]
        start, end = part[1] - part[0], part[-2] - part[-1]
        if is_smooth:
            start = part[1] - part[-2]
            end = -start
        found += fit(part, start / np.hypot(*start), end / np.hypot(*end), tolerance)
    return found


def fit(p, start, end, tolerance):
    """The curves through the points `p` that leave them in the directions `start` and `end`."""
    if len(p) == 2:
        third = np.hypot(*(p[1] - p[0])) / 3
        return [(p[0], p[0] + start * third, p[1] + end * third, p[1])]
    u = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    u /= u[-1]
    for _ in range(6):
        b = nearest_curve(p, u, start, end)
        away = curve_at(b, u) - p
        error = np.hypot(*away.T)
        worst = int(error.argmax())
        if error[worst] < tolerance:
            return [tuple(b)]
        u = nearer(b, u, away)
    worst = min(max(worst, 1), len(p) - 2)
    middle = p[worst - 1] - p[worst + 1]
    middle = middle / np.hypot(*middle)
    return fit(p[: worst + 1], start, middle, tolerance) + fit(p[worst:], -middle, end, tolerance)


def weights(u):
    """How much each of the four points of a curve counts at `u`."""
    t = u[:, None]
    return (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t**3


def curve_at(b, u):
    """The points of the curve `b` at the places `u` (0..1)."""
    b0, b1, b2, b3 = weights(u)
    return b[0] * b0 + b[1] * b1 + b[2] * b2 + b[3] * b3


def nearest_curve(p, u, start, end):
    """The curve from the first to the last point with the least squares of distances, by the lengths of its handles."""
    b0, b1, b2, b3 = weights(u)
    a1, a2 = start * b1, end * b2
    rest = p - (p[0] * (b0 + b1) + p[-1] * (b2 + b3))
    c = np.array([[(a1 * a1).sum(), (a1 * a2).sum()], [(a1 * a2).sum(), (a2 * a2).sum()]])
    length = np.hypot(*(p[-1] - p[0]))
    handles = np.array([length / 3, length / 3])
    if abs(np.linalg.det(c)) > 1e-9:
        solved = np.linalg.solve(c, np.array([(a1 * rest).sum(), (a2 * rest).sum()]))
        if solved.min() > length * 1e-3 and solved.max() < length * 3:
            handles = solved
    return np.array([p[0], p[0] + start * handles[0], p[-1] + end * handles[1], p[-1]])


def nearer(b, u, away):
    """Moves every place `u` on the curve `b` towards the point it stands for (a step of Newton's method)."""
    t = u[:, None]
    d1 = 3 * (1 - t) ** 2 * (b[1] - b[0]) + 6 * t * (1 - t) * (b[2] - b[1]) + 3 * t * t * (b[3] - b[2])
    d2 = 6 * (1 - t) * (b[2] - 2 * b[1] + b[0]) + 6 * t * (b[3] - 2 * b[2] + b[1])
    slope = (d1 * d1).sum(1) + (away * d2).sum(1)
    slope = np.where(np.abs(slope) > 1e-9, slope, 1)
    return np.maximum.accumulate(np.clip(u - (away * d1).sum(1) / slope, 0, 1))
