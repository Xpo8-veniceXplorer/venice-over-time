"""Build the repeatable MapLibre sprite atlas with Python 3 and no dependencies."""

import json
import math
from pathlib import Path
import struct
import zlib


OUT = Path(__file__).resolve().parents[1] / 'public' / 'engraving'
SIZE = 32
INK = (84, 65, 45)
WATER_INK = (77, 105, 96)

# Tile coordinates are logical pixels. Ink coverage is intentionally sparse
# because this map is commonly viewed from a steep, distant perspective.
PATTERNS = {
    'engraving-wall': ((235, 218, 184), INK, [
        # Staggered courses with broken joins.
        (1, 5, 18, 5, 0.9, 0.27), (21, 5, 32, 5, 0.85, 0.22),
        (-2, 14, 10, 14, 0.8, 0.22), (13, 14, 27, 14, 0.9, 0.28),
        (5, 23, 23, 23, 0.85, 0.23), (26, 23, 32, 23, 0.85, 0.20),
        (1, 31, 13, 31, 0.85, 0.22), (16, 31, 29, 31, 0.85, 0.24),
        (10, 5, 10, 10, 0.72, 0.16), (25, 5, 25, 12, 0.7, 0.18),
        (4, 14, 4, 20, 0.72, 0.17), (19, 14, 19, 18, 0.7, 0.15),
        (11, 23, 11, 27, 0.75, 0.17), (27, 23, 27, 29, 0.72, 0.18),
        # Short, dark openings in the mostly unprinted plaster.
        (5, 7, 5, 11, 2.3, 0.60), (14, 7, 14, 11, 2.1, 0.62),
        (24, 7, 24, 11, 2.1, 0.57), (5, 21, 5, 25, 2.2, 0.56),
        (14, 21, 14, 25, 2.1, 0.59), (24, 21, 24, 25, 2.1, 0.55),
    ]),
    'engraving-roof': ((170, 128, 91), INK, [
        (-3, 14, 6, 0, 0.92, 0.28), (5, 15, 12, 4, 0.95, 0.25),
        (9, 27, 21, 8, 1.03, 0.28), (18, 29, 27, 15, 0.96, 0.25),
        (24, 33, 35, 16, 1.0, 0.27), (30, 11, 35, 3, 0.85, 0.22),
        (3, 27, 5, 24, 0.76, 0.17), (22, 6, 26, 0, 0.86, 0.19),
    ]),
    'engraving-water': ((181, 197, 188), WATER_INK, [
        # Broken ripple marks with small changes of slope and no strong grid.
        (2, 4, 11, 4.25, 0.74, 0.20), (12, 5.15, 17, 4.85, 0.67, 0.15),
        (23, 10, 32, 9.6, 0.82, 0.24), (-2, 12, 4, 11.8, 0.66, 0.15),
        (6, 17, 14, 16.55, 0.78, 0.23), (15, 18, 22, 17.75, 0.68, 0.18),
        (22, 24, 33, 24.25, 0.84, 0.23), (1, 25.2, 6, 25.1, 0.68, 0.15),
        (10, 30, 20, 29.65, 0.78, 0.20),
    ]),
}

for name, paper in [('ochre', (223, 193, 154)), ('ivory', (243, 231, 205))]:
    PATTERNS['engraving-wall-' + name] = (paper, INK, PATTERNS['engraving-wall'][2])


def rasterize(base, ink, strokes, ratio):
    """Wrap each stroke at the tile edges and resolve it with coverage sampling."""
    samples = ratio * 4
    span = SIZE * samples
    cover = [0.0] * (span * span)
    for x1, y1, x2, y2, width, strength in strokes:
        dx, dy = x2 - x1, y2 - y1
        length_squared = dx * dx + dy * dy
        radius = width / 2
        for py in range(math.floor((min(y1, y2) - radius) * samples),
                        math.ceil((max(y1, y2) + radius) * samples)):
            for px in range(math.floor((min(x1, x2) - radius) * samples),
                            math.ceil((max(x1, x2) + radius) * samples)):
                x = (px + 0.5) / samples - x1
                y = (py + 0.5) / samples - y1
                t = max(0, min(1, (x * dx + y * dy) / length_squared))
                if math.hypot(x - dx * t, y - dy * t) <= radius:
                    index = (py % span) * span + px % span
                    cover[index] = max(cover[index], strength)

    width = SIZE * ratio
    rows = []
    for y in range(width):
        row = bytearray()
        for x in range(width):
            alpha = sum(
                cover[(y * 4 + sy) * span + x * 4 + sx]
                for sy in range(4) for sx in range(4)
            ) / 16
            row.extend(round(paper + alpha * (pigment - paper)) for paper, pigment in zip(base, ink))
            row.append(255)
        rows.append(row)
    return rows


def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))


def write_atlas(ratio):
    width = SIZE * ratio
    tiles = [rasterize(base, ink, strokes, ratio) for base, ink, strokes in PATTERNS.values()]
    scanlines = b''.join(b'\0' + b''.join(rows[y] for rows in tiles) for y in range(width))
    prefix = OUT / ('sprite' if ratio == 1 else 'sprite@2x')
    header = struct.pack('>IIBBBBB', width * len(tiles), width, 8, 6, 0, 0, 0)
    prefix.with_suffix('.png').write_bytes(
        b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) +
        chunk(b'IDAT', zlib.compress(scanlines, 9)) + chunk(b'IEND', b'')
    )
    index = {
        name: {'width': width, 'height': width, 'x': position * width, 'y': 0, 'pixelRatio': ratio}
        for position, name in enumerate(PATTERNS)
    }
    prefix.with_suffix('.json').write_text(json.dumps(index, indent=2) + '\n')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for pixel_ratio in (1, 2):
        write_atlas(pixel_ratio)
